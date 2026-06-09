import type {
  BillingOrderRepositoryPort,
  BillingStateTransitionRecord,
  CreateBillingOrderRecord,
  CreatePaymentRecordInput,
  PaymentCallbackInput
} from "../billing.repository";
import { BillingOrderService } from "../billing.service";
import { BillingOrderStateMachine } from "../billing-order-state-machine";
import { BillingOrder } from "../entities/billing-order.entity";
import { PaymentRecord } from "../entities/payment-record.entity";
import { BillingOrderStatus } from "../enums/billing-order-status.enum";
import { PaymentStatus } from "../enums/payment-status.enum";

class InMemoryBillingOrderRepository implements BillingOrderRepositoryPort {
  readonly orders = new Map<string, BillingOrder>();
  readonly callbacks = new Set<string>();
  readonly logs: BillingStateTransitionRecord[] = [];
  readonly paymentRecords: PaymentRecord[] = [];
  private sequence = 0;

  async createPendingOrder(input: CreateBillingOrderRecord): Promise<BillingOrder> {
    const order = this.createOrder({
      id: `order-${++this.sequence}`,
      orderNo: `BO-${this.sequence}`,
      tenantId: input.tenantId,
      userId: input.userId,
      activityId: input.activityId,
      status: BillingOrderStatus.PENDING_PAY,
      quantity: input.quantity,
      quotaAmount: input.quantity * 1000,
      amountCents: input.quantity * 100,
      paymentTimeoutAt: new Date(Date.now() + input.timeoutMinutes * 60 * 1000)
    });
    this.orders.set(order.id, order);
    this.logs.push({
      orderId: order.id,
      tenantId: order.tenantId,
      fromStatus: BillingOrderStatus.CREATED,
      toStatus: BillingOrderStatus.PENDING_PAY,
      operatorId: input.userId,
      requestId: input.requestId
    });
    return order;
  }

  async findOrder(tenantId: string, orderId: string): Promise<BillingOrder | null> {
    const order = this.orders.get(orderId);
    return order?.tenantId === tenantId ? order : null;
  }

  async findOrderByNo(orderNo: string): Promise<BillingOrder | null> {
    return [...this.orders.values()].find((order) => order.orderNo === orderNo) ?? null;
  }

  async transitionOrder(input: BillingStateTransitionRecord): Promise<BillingOrder> {
    const order = this.orders.get(input.orderId);
    if (!order) {
      throw new Error("order not found");
    }
    order.status = input.toStatus;
    Object.assign(order, input.patch ?? {});
    this.logs.push(input);
    return order;
  }

  async createPaymentRecord(input: CreatePaymentRecordInput): Promise<PaymentRecord> {
    const record = {
      id: `payment-${this.paymentRecords.length + 1}`,
      tenantId: input.order.tenantId,
      orderId: input.order.id,
      provider: input.provider,
      providerPaymentNo: input.providerPaymentNo,
      status: PaymentStatus.INITIATED,
      amountCents: input.order.amountCents,
      currency: input.order.currency,
      paidAt: null,
      metadata: input.metadata ?? null,
      createdAt: new Date(),
      updatedAt: new Date()
    } as PaymentRecord;
    this.paymentRecords.push(record);
    return record;
  }

  async handleSuccessfulPaymentCallback(input: PaymentCallbackInput): Promise<{
    order: BillingOrder;
    duplicate: boolean;
    shouldProvision: boolean;
  }> {
    const order = await this.findOrderByNo(input.orderNo);
    if (!order) {
      throw new Error("order not found");
    }

    const callbackKey = `${input.provider}:${input.callbackEventId}`;
    if (this.callbacks.has(callbackKey)) {
      return { order, duplicate: true, shouldProvision: false };
    }
    this.callbacks.add(callbackKey);

    if (order.status !== BillingOrderStatus.PENDING_PAY) {
      return { order, duplicate: false, shouldProvision: false };
    }
    if (order.amountCents !== input.amountCents) {
      throw new Error("amount mismatch");
    }

    const fromStatus = order.status;
    order.status = BillingOrderStatus.PAID;
    order.paidAt = input.paidAt;
    this.logs.push({
      orderId: order.id,
      tenantId: order.tenantId,
      fromStatus,
      toStatus: BillingOrderStatus.PAID,
      operatorId: "payment_callback",
      requestId: input.requestId
    });
    return { order, duplicate: false, shouldProvision: true };
  }

  async recordIgnoredPaymentCallback(input: PaymentCallbackInput): Promise<{ duplicate: boolean }> {
    const callbackKey = `${input.provider}:${input.callbackEventId}`;
    if (this.callbacks.has(callbackKey)) {
      return { duplicate: true };
    }
    this.callbacks.add(callbackKey);
    return { duplicate: false };
  }

  async cancelPendingOrderByTimeout(input: {
    tenantId: string;
    orderId: string;
    requestId: string;
    now: Date;
  }): Promise<{ order: BillingOrder | null; cancelled: boolean }> {
    const order = await this.findOrder(input.tenantId, input.orderId);
    if (!order || order.status !== BillingOrderStatus.PENDING_PAY || order.paymentTimeoutAt > input.now) {
      return { order, cancelled: false };
    }

    const fromStatus = order.status;
    order.status = BillingOrderStatus.CANCELLED;
    order.cancelledAt = input.now;
    this.logs.push({
      orderId: order.id,
      tenantId: order.tenantId,
      fromStatus,
      toStatus: BillingOrderStatus.CANCELLED,
      operatorId: "billing-timeout-worker",
      requestId: input.requestId
    });
    return { order, cancelled: true };
  }

  createOrder(input: Partial<BillingOrder>): BillingOrder {
    return {
      id: input.id ?? "order-1",
      orderNo: input.orderNo ?? "BO-1",
      tenantId: input.tenantId ?? "tenant-1",
      userId: input.userId ?? "user-1",
      activityId: input.activityId ?? "activity-1",
      status: input.status ?? BillingOrderStatus.PENDING_PAY,
      quantity: input.quantity ?? 1,
      quotaAmount: input.quotaAmount ?? 1000,
      amountCents: input.amountCents ?? 100,
      currency: input.currency ?? "CNY",
      paymentTimeoutAt: input.paymentTimeoutAt ?? new Date(Date.now() + 60_000),
      paidAt: input.paidAt ?? null,
      cancelledAt: input.cancelledAt ?? null,
      provisionedAt: input.provisionedAt ?? null,
      failureReason: input.failureReason ?? null,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }
}

describe("BillingOrderStateMachine", () => {
  it("allows payable order success and provisioning flow", () => {
    const stateMachine = new BillingOrderStateMachine();

    expect(() =>
      stateMachine.validateTransition(BillingOrderStatus.PENDING_PAY, BillingOrderStatus.PAID)
    ).not.toThrow();
    expect(() =>
      stateMachine.validateTransition(BillingOrderStatus.PAID, BillingOrderStatus.PROVISIONING)
    ).not.toThrow();
  });

  it("rejects timeout cancellation after payment succeeds", () => {
    const stateMachine = new BillingOrderStateMachine();

    expect(() =>
      stateMachine.validateTransition(BillingOrderStatus.PAID, BillingOrderStatus.CANCELLED)
    ).toThrow(expect.objectContaining({ code: "BILLING_ORDER_INVALID_TRANSITION" }));
  });
});

describe("BillingOrderService", () => {
  it("handles duplicate payment callbacks idempotently and publishes provision once", async () => {
    const repository = new InMemoryBillingOrderRepository();
    const order = repository.createOrder({ id: "order-1", orderNo: "BO-1" });
    repository.orders.set(order.id, order);
    const publishProvision = jest.fn().mockResolvedValue(undefined);
    const service = new BillingOrderService({
      repository,
      mqPublisher: { publishProvision } as never
    });

    const first = await service.handlePaymentCallback(callbackPayload(), "req-1");
    const second = await service.handlePaymentCallback(callbackPayload(), "req-2");

    expect(first).toMatchObject({ duplicate: false, provisionMessageSent: true, status: "PAID" });
    expect(second).toMatchObject({ duplicate: true, provisionMessageSent: false, status: "PAID" });
    expect(publishProvision).toHaveBeenCalledTimes(1);
    expect(repository.logs.filter((log) => log.toStatus === BillingOrderStatus.PAID)).toHaveLength(1);
  });

  it("cancels only expired pending orders and does not cancel paid orders", async () => {
    const repository = new InMemoryBillingOrderRepository();
    const pending = repository.createOrder({
      id: "order-pending",
      paymentTimeoutAt: new Date(Date.now() - 1000)
    });
    const paid = repository.createOrder({
      id: "order-paid",
      orderNo: "BO-PAID",
      status: BillingOrderStatus.PAID,
      paymentTimeoutAt: new Date(Date.now() - 1000)
    });
    repository.orders.set(pending.id, pending);
    repository.orders.set(paid.id, paid);
    const service = new BillingOrderService({ repository });

    const cancelled = await service.cancelTimedOutOrder({
      tenantId: "tenant-1",
      orderId: pending.id,
      requestId: "timeout-1",
      now: new Date()
    });
    const ignored = await service.cancelTimedOutOrder({
      tenantId: "tenant-1",
      orderId: paid.id,
      requestId: "timeout-2",
      now: new Date()
    });

    expect(cancelled).toMatchObject({ cancelled: true, status: BillingOrderStatus.CANCELLED });
    expect(ignored).toMatchObject({ cancelled: false, status: BillingOrderStatus.PAID });
  });
});

function callbackPayload() {
  return {
    provider: "mock-pay",
    callbackEventId: "evt-1",
    orderNo: "BO-1",
    providerPaymentNo: "PAY-1",
    status: "SUCCESS" as const,
    amountCents: 100,
    paidAt: new Date().toISOString()
  };
}
