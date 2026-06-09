import { AppError } from "../../middlewares/error.middleware";
import { broadcastBillingOrderStatusChanged } from "../../providers/websocket.provider";
import { writeAuditLog } from "../audit/audit.service";
import { BillingMqPublisher } from "./billing-mq.publisher";
import {
  BillingOrderRepository,
  type BillingOrderRepositoryPort
} from "./billing.repository";
import { BillingOrderStateMachine } from "./billing-order-state-machine";
import type {
  BillingOrderView,
  CreateBillingOrderDto,
  InitiatePaymentDto,
  PaymentCallbackDto,
  PaymentInitiationView
} from "./dto/billing.dto";
import { BillingOrder } from "./entities/billing-order.entity";
import { BillingOrderStatus } from "./enums/billing-order-status.enum";
import { PaymentStatus } from "./enums/payment-status.enum";

export interface BillingOrderServicePorts {
  repository?: BillingOrderRepositoryPort;
  stateMachine?: BillingOrderStateMachine;
  mqPublisher?: BillingMqPublisher;
  scheduler?: {
    scheduleTimeout(data: { tenantId: string; orderId: string; orderNo: string }, delayMs: number): Promise<void>;
  };
}

// BillingOrderService coordinates package reservation, payment idempotency, timeout cancellation, MQ, audit, and realtime push.
export class BillingOrderService {
  private readonly repository: BillingOrderRepositoryPort;
  private readonly stateMachine: BillingOrderStateMachine;
  private readonly mqPublisher: BillingMqPublisher;
  private readonly scheduler?: BillingOrderServicePorts["scheduler"];

  constructor(ports: BillingOrderServicePorts = {}) {
    this.repository = ports.repository ?? new BillingOrderRepository();
    this.stateMachine = ports.stateMachine ?? new BillingOrderStateMachine();
    this.mqPublisher = ports.mqPublisher ?? new BillingMqPublisher();
    this.scheduler = ports.scheduler;
  }

  async createOrder(input: CreateBillingOrderDto, context: {
    tenantId: string;
    userId: string;
    requestId: string;
  }): Promise<BillingOrderView> {
    this.assertCreateOrderInput(input);
    const order = await this.repository.createPendingOrder({
      tenantId: context.tenantId,
      userId: context.userId,
      activityId: input.activityId,
      quantity: input.quantity,
      timeoutMinutes: input.timeoutMinutes ?? 15,
      requestId: context.requestId
    });

    await this.scheduleTimeout(order);
    this.audit(order, "BILLING_ORDER_CREATE", context.requestId, context.userId);
    this.pushOrderStatus(order);
    return this.toOrderView(order);
  }

  async initiatePayment(
    orderId: string,
    input: InitiatePaymentDto,
    context: { tenantId: string; userId: string; requestId: string }
  ): Promise<PaymentInitiationView> {
    const order = await this.requireOrder(context.tenantId, orderId);
    if (order.userId !== context.userId) {
      throw new AppError("BILLING_ORDER_FORBIDDEN", "Cannot pay another user's order", 403);
    }
    if (order.status !== BillingOrderStatus.PENDING_PAY) {
      throw new AppError("BILLING_ORDER_NOT_PAYABLE", "Billing order is not pending payment", 409);
    }

    const provider = input.provider ?? "mock-pay";
    const providerPaymentNo = `PAY${order.orderNo}${Date.now()}`;
    await this.repository.createPaymentRecord({
      order,
      provider,
      providerPaymentNo,
      metadata: { mode: "mock", requestId: context.requestId }
    });
    this.audit(order, "BILLING_PAYMENT_INITIATE", context.requestId, context.userId);

    return {
      orderNo: order.orderNo,
      provider,
      providerPaymentNo,
      amountCents: order.amountCents,
      currency: order.currency,
      checkoutUrl: `mockpay://checkout/${providerPaymentNo}`
    };
  }

  async handlePaymentCallback(input: PaymentCallbackDto, requestId: string): Promise<{
    orderNo: string;
    status: string;
    duplicate: boolean;
    provisionMessageSent: boolean;
  }> {
    this.assertPaymentCallbackInput(input);
    if (input.status !== "SUCCESS") {
      const result = await this.repository.recordIgnoredPaymentCallback({
        provider: input.provider ?? "mock-pay",
        callbackEventId: input.callbackEventId,
        orderNo: input.orderNo,
        providerPaymentNo: input.providerPaymentNo,
        status: PaymentStatus.FAILED,
        amountCents: input.amountCents,
        paidAt: input.paidAt ? new Date(input.paidAt) : new Date(),
        requestId,
        payload: input as unknown as Record<string, unknown>
      });
      return {
        orderNo: input.orderNo,
        status: "IGNORED",
        duplicate: result.duplicate,
        provisionMessageSent: false
      };
    }

    const existingOrder = await this.repository.findOrderByNo(input.orderNo);
    if (existingOrder?.status === BillingOrderStatus.PENDING_PAY) {
      this.stateMachine.validateTransition(existingOrder.status, BillingOrderStatus.PAID);
    }

    const result = await this.repository.handleSuccessfulPaymentCallback({
      provider: input.provider ?? "mock-pay",
      callbackEventId: input.callbackEventId,
      orderNo: input.orderNo,
      providerPaymentNo: input.providerPaymentNo,
      status: PaymentStatus.SUCCESS,
      amountCents: input.amountCents,
      paidAt: input.paidAt ? new Date(input.paidAt) : new Date(),
      requestId,
      payload: input as unknown as Record<string, unknown>
    });

    if (result.shouldProvision) {
      await this.mqPublisher.publishProvision(result.order, input.callbackEventId);
      this.audit(result.order, "BILLING_PAYMENT_CALLBACK_SUCCESS", requestId, "payment_callback");
      this.pushOrderStatus(result.order);
    }

    return {
      orderNo: result.order.orderNo,
      status: result.order.status,
      duplicate: result.duplicate,
      provisionMessageSent: result.shouldProvision
    };
  }

  async cancelTimedOutOrder(input: {
    tenantId: string;
    orderId: string;
    requestId: string;
    now: Date;
  }): Promise<{ orderId: string; cancelled: boolean; status?: string }> {
    const order = await this.repository.findOrder(input.tenantId, input.orderId);
    if (order?.status === BillingOrderStatus.PENDING_PAY && order.paymentTimeoutAt <= input.now) {
      this.stateMachine.validateTransition(order.status, BillingOrderStatus.CANCELLED);
    }

    const result = await this.repository.cancelPendingOrderByTimeout(input);
    if (result.order && result.cancelled) {
      this.audit(result.order, "BILLING_ORDER_TIMEOUT_CANCEL", input.requestId, "billing-timeout-worker");
      this.pushOrderStatus(result.order);
    }

    return {
      orderId: input.orderId,
      cancelled: result.cancelled,
      status: result.order?.status
    };
  }

  private async requireOrder(tenantId: string, orderId: string): Promise<BillingOrder> {
    if (!orderId) {
      throw new AppError("VALIDATION_ERROR", "orderId is required", 400);
    }

    const order = await this.repository.findOrder(tenantId, orderId);
    if (!order) {
      throw new AppError("BILLING_ORDER_NOT_FOUND", "Billing order not found", 404);
    }

    return order;
  }

  private assertCreateOrderInput(input: CreateBillingOrderDto): void {
    if (!input.activityId) {
      throw new AppError("VALIDATION_ERROR", "activityId is required", 400);
    }
    if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
      throw new AppError("VALIDATION_ERROR", "quantity must be a positive integer", 400);
    }
    if (input.timeoutMinutes !== undefined && input.timeoutMinutes <= 0) {
      throw new AppError("VALIDATION_ERROR", "timeoutMinutes must be positive", 400);
    }
  }

  private assertPaymentCallbackInput(input: PaymentCallbackDto): void {
    for (const field of ["callbackEventId", "orderNo", "providerPaymentNo", "status"] as const) {
      if (!input[field]) {
        throw new AppError("VALIDATION_ERROR", `${field} is required`, 400);
      }
    }
    if (!Number.isInteger(input.amountCents) || input.amountCents < 0) {
      throw new AppError("VALIDATION_ERROR", "amountCents must be a non-negative integer", 400);
    }
  }

  private async scheduleTimeout(order: BillingOrder): Promise<void> {
    const delayMs = order.paymentTimeoutAt.getTime() - Date.now();
    if (this.scheduler) {
      await this.scheduler.scheduleTimeout(
        { tenantId: order.tenantId, orderId: order.id, orderNo: order.orderNo },
        delayMs
      );
      return;
    }

    const { scheduleBillingOrderTimeout } = await import("./billing-timeout.queue");
    await scheduleBillingOrderTimeout(
      { tenantId: order.tenantId, orderId: order.id, orderNo: order.orderNo },
      delayMs
    );
  }

  private audit(order: BillingOrder, action: string, requestId: string, operatorId: string): void {
    writeAuditLog({
      tenantId: order.tenantId,
      operatorId,
      action,
      resourceType: "billing_order",
      resourceId: order.id,
      requestId,
      result: "SUCCESS"
    });
  }

  private pushOrderStatus(order: BillingOrder): void {
    broadcastBillingOrderStatusChanged({
      tenantId: order.tenantId,
      userId: order.userId,
      orderId: order.id,
      orderNo: order.orderNo,
      status: order.status
    });
  }

  private toOrderView(order: BillingOrder): BillingOrderView {
    return {
      id: order.id,
      orderNo: order.orderNo,
      tenantId: order.tenantId,
      activityId: order.activityId,
      status: order.status,
      quantity: order.quantity,
      quotaAmount: order.quotaAmount,
      amountCents: order.amountCents,
      currency: order.currency,
      paymentTimeoutAt: order.paymentTimeoutAt.toISOString()
    };
  }
}

export const billingOrderService = new BillingOrderService();
