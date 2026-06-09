import type { EntityManager } from "typeorm";
import { AppDataSource } from "../../config/data-source";
import { AppError } from "../../middlewares/error.middleware";
import { BillingOrder } from "./entities/billing-order.entity";
import { BillingOrderStateLog } from "./entities/billing-order-state-log.entity";
import { PaymentCallbackLog } from "./entities/payment-callback-log.entity";
import { PaymentRecord } from "./entities/payment-record.entity";
import { QuotaActivity } from "./entities/quota-activity.entity";
import { BillingOrderStatus } from "./enums/billing-order-status.enum";
import { PaymentStatus } from "./enums/payment-status.enum";

export interface CreateBillingOrderRecord {
  tenantId: string;
  userId: string;
  activityId: string;
  quantity: number;
  timeoutMinutes: number;
  requestId: string;
}

export interface BillingStateTransitionRecord {
  orderId: string;
  tenantId: string;
  fromStatus: BillingOrderStatus;
  toStatus: BillingOrderStatus;
  operatorId: string;
  reason?: string;
  requestId: string;
  metadata?: Record<string, unknown>;
  patch?: Partial<BillingOrder>;
}

export interface CreatePaymentRecordInput {
  order: BillingOrder;
  provider: string;
  providerPaymentNo: string;
  metadata?: Record<string, unknown>;
}

export interface PaymentCallbackInput {
  provider: string;
  callbackEventId: string;
  orderNo: string;
  providerPaymentNo: string;
  status: PaymentStatus;
  amountCents: number;
  paidAt: Date;
  requestId: string;
  payload: Record<string, unknown>;
}

export interface BillingOrderRepositoryPort {
  createPendingOrder(input: CreateBillingOrderRecord): Promise<BillingOrder>;
  findOrder(tenantId: string, orderId: string): Promise<BillingOrder | null>;
  findOrderByNo(orderNo: string): Promise<BillingOrder | null>;
  transitionOrder(input: BillingStateTransitionRecord): Promise<BillingOrder>;
  createPaymentRecord(input: CreatePaymentRecordInput): Promise<PaymentRecord>;
  handleSuccessfulPaymentCallback(input: PaymentCallbackInput): Promise<{
    order: BillingOrder;
    duplicate: boolean;
    shouldProvision: boolean;
  }>;
  recordIgnoredPaymentCallback(input: PaymentCallbackInput): Promise<{ duplicate: boolean }>;
  cancelPendingOrderByTimeout(input: {
    tenantId: string;
    orderId: string;
    requestId: string;
    now: Date;
  }): Promise<{ order: BillingOrder | null; cancelled: boolean }>;
}

// BillingOrderRepository keeps order, stock reservation, payment, and state logs transactionally aligned.
export class BillingOrderRepository implements BillingOrderRepositoryPort {
  async createPendingOrder(input: CreateBillingOrderRecord): Promise<BillingOrder> {
    return AppDataSource.transaction(async (manager) => {
      const activityRepo = manager.getRepository(QuotaActivity);
      const activity = await activityRepo.findOne({
        where: { id: input.activityId, tenantId: input.tenantId }
      });
      if (!activity || activity.status !== "ONLINE") {
        throw new AppError("QUOTA_ACTIVITY_NOT_FOUND", "Quota activity is not available", 404);
      }

      const now = new Date();
      if (activity.startsAt > now || activity.endsAt <= now) {
        throw new AppError("QUOTA_ACTIVITY_INACTIVE", "Quota activity is not in sale window", 409);
      }
      if (activity.availableStock < input.quantity) {
        throw new AppError("QUOTA_ACTIVITY_STOCK_EMPTY", "Quota activity stock is insufficient", 409);
      }

      activity.availableStock -= input.quantity;
      await activityRepo.save(activity);

      const orderRepo = manager.getRepository(BillingOrder);
      const order = await orderRepo.save(
        orderRepo.create({
          orderNo: this.createOrderNo(),
          tenantId: input.tenantId,
          userId: input.userId,
          activityId: activity.id,
          status: BillingOrderStatus.PENDING_PAY,
          quantity: input.quantity,
          quotaAmount: activity.quotaAmount * input.quantity,
          amountCents: activity.unitPriceCents * input.quantity,
          currency: activity.currency,
          paymentTimeoutAt: new Date(now.getTime() + input.timeoutMinutes * 60 * 1000)
        })
      );

      await this.writeStateLog(manager, {
        orderId: order.id,
        tenantId: order.tenantId,
        fromStatus: null,
        toStatus: BillingOrderStatus.CREATED,
        operatorId: input.userId,
        reason: "order_created",
        requestId: input.requestId
      });
      await this.writeStateLog(manager, {
        orderId: order.id,
        tenantId: order.tenantId,
        fromStatus: BillingOrderStatus.CREATED,
        toStatus: BillingOrderStatus.PENDING_PAY,
        operatorId: input.userId,
        reason: "waiting_for_payment",
        requestId: input.requestId
      });

      return order;
    });
  }

  async findOrder(tenantId: string, orderId: string): Promise<BillingOrder | null> {
    return AppDataSource.getRepository(BillingOrder).findOne({ where: { tenantId, id: orderId } });
  }

  async findOrderByNo(orderNo: string): Promise<BillingOrder | null> {
    return AppDataSource.getRepository(BillingOrder).findOne({ where: { orderNo } });
  }

  async transitionOrder(input: BillingStateTransitionRecord): Promise<BillingOrder> {
    return AppDataSource.transaction(async (manager) => {
      const orderRepo = manager.getRepository(BillingOrder);
      const order = await orderRepo.findOne({
        where: { tenantId: input.tenantId, id: input.orderId }
      });
      if (!order) {
        throw new AppError("BILLING_ORDER_NOT_FOUND", "Billing order not found", 404);
      }

      order.status = input.toStatus;
      Object.assign(order, input.patch ?? {});
      const saved = await orderRepo.save(order);
      await this.writeStateLog(manager, input);
      return saved;
    });
  }

  async createPaymentRecord(input: CreatePaymentRecordInput): Promise<PaymentRecord> {
    const repo = AppDataSource.getRepository(PaymentRecord);
    const existing = await repo.findOne({
      where: { provider: input.provider, providerPaymentNo: input.providerPaymentNo }
    });
    if (existing) {
      return existing;
    }

    return repo.save(
      repo.create({
        tenantId: input.order.tenantId,
        orderId: input.order.id,
        provider: input.provider,
        providerPaymentNo: input.providerPaymentNo,
        status: PaymentStatus.INITIATED,
        amountCents: input.order.amountCents,
        currency: input.order.currency,
        metadata: input.metadata ?? null
      })
    );
  }

  async handleSuccessfulPaymentCallback(input: PaymentCallbackInput): Promise<{
    order: BillingOrder;
    duplicate: boolean;
    shouldProvision: boolean;
  }> {
    return AppDataSource.transaction(async (manager) => {
      const callbackRepo = manager.getRepository(PaymentCallbackLog);
      const existingCallback = await callbackRepo.findOne({
        where: { provider: input.provider, callbackEventId: input.callbackEventId }
      });
      const order = await manager.getRepository(BillingOrder).findOne({ where: { orderNo: input.orderNo } });
      if (!order) {
        throw new AppError("BILLING_ORDER_NOT_FOUND", "Billing order not found", 404);
      }

      if (existingCallback) {
        return { order, duplicate: true, shouldProvision: false };
      }

      await callbackRepo.save(
        callbackRepo.create({
          provider: input.provider,
          callbackEventId: input.callbackEventId,
          orderNo: input.orderNo,
          providerPaymentNo: input.providerPaymentNo,
          handledResult: "PROCESSED",
          payload: input.payload,
          requestId: input.requestId
        })
      );

      await this.upsertSuccessfulPaymentRecord(manager, input, order);
      if (order.status !== BillingOrderStatus.PENDING_PAY) {
        return { order, duplicate: false, shouldProvision: false };
      }
      if (order.amountCents !== input.amountCents) {
        throw new AppError("PAYMENT_AMOUNT_MISMATCH", "Payment amount does not match order", 409);
      }

      const fromStatus = order.status;
      order.status = BillingOrderStatus.PAID;
      order.paidAt = input.paidAt;
      const saved = await manager.getRepository(BillingOrder).save(order);
      await this.writeStateLog(manager, {
        orderId: order.id,
        tenantId: order.tenantId,
        fromStatus,
        toStatus: BillingOrderStatus.PAID,
        operatorId: "payment_callback",
        reason: "payment_success_callback",
        requestId: input.requestId,
        metadata: { provider: input.provider, callbackEventId: input.callbackEventId }
      });

      return { order: saved, duplicate: false, shouldProvision: true };
    });
  }

  async recordIgnoredPaymentCallback(input: PaymentCallbackInput): Promise<{ duplicate: boolean }> {
    return AppDataSource.transaction(async (manager) => {
      const callbackRepo = manager.getRepository(PaymentCallbackLog);
      const existingCallback = await callbackRepo.findOne({
        where: { provider: input.provider, callbackEventId: input.callbackEventId }
      });
      if (existingCallback) {
        return { duplicate: true };
      }

      await callbackRepo.save(
        callbackRepo.create({
          provider: input.provider,
          callbackEventId: input.callbackEventId,
          orderNo: input.orderNo,
          providerPaymentNo: input.providerPaymentNo,
          handledResult: "IGNORED",
          payload: input.payload,
          requestId: input.requestId
        })
      );

      return { duplicate: false };
    });
  }

  async cancelPendingOrderByTimeout(input: {
    tenantId: string;
    orderId: string;
    requestId: string;
    now: Date;
  }): Promise<{ order: BillingOrder | null; cancelled: boolean }> {
    return AppDataSource.transaction(async (manager) => {
      const orderRepo = manager.getRepository(BillingOrder);
      const order = await orderRepo.findOne({
        where: { tenantId: input.tenantId, id: input.orderId }
      });
      if (!order) {
        return { order: null, cancelled: false };
      }
      if (order.status !== BillingOrderStatus.PENDING_PAY || order.paymentTimeoutAt > input.now) {
        return { order, cancelled: false };
      }

      const fromStatus = order.status;
      order.status = BillingOrderStatus.CANCELLED;
      order.cancelledAt = input.now;
      const saved = await orderRepo.save(order);
      await manager
        .createQueryBuilder()
        .update(QuotaActivity)
        .set({ availableStock: () => "available_stock + :quantity" })
        .where("id = :activityId", { activityId: order.activityId })
        .setParameter("quantity", order.quantity)
        .execute();
      await this.writeStateLog(manager, {
        orderId: order.id,
        tenantId: order.tenantId,
        fromStatus,
        toStatus: BillingOrderStatus.CANCELLED,
        operatorId: "billing-timeout-worker",
        reason: "payment_timeout",
        requestId: input.requestId
      });

      return { order: saved, cancelled: true };
    });
  }

  private async upsertSuccessfulPaymentRecord(
    manager: EntityManager,
    input: PaymentCallbackInput,
    order: BillingOrder
  ): Promise<void> {
    const repo = manager.getRepository(PaymentRecord);
    const existing = await repo.findOne({
      where: { provider: input.provider, providerPaymentNo: input.providerPaymentNo }
    });

    const record =
      existing ??
      repo.create({
        tenantId: order.tenantId,
        orderId: order.id,
        provider: input.provider,
        providerPaymentNo: input.providerPaymentNo,
        amountCents: input.amountCents,
        currency: order.currency
      });
    record.status = input.status;
    record.paidAt = input.paidAt;
    record.metadata = input.payload;
    await repo.save(record);
  }

  private async writeStateLog(
    manager: EntityManager,
    input: Omit<BillingStateTransitionRecord, "fromStatus"> & {
      fromStatus: BillingOrderStatus | null;
    }
  ): Promise<void> {
    const repo = manager.getRepository(BillingOrderStateLog);
    await repo.save(
      repo.create({
        tenantId: input.tenantId,
        orderId: input.orderId,
        fromStatus: input.fromStatus,
        toStatus: input.toStatus,
        operatorId: input.operatorId,
        reason: input.reason ?? null,
        requestId: input.requestId,
        metadata: input.metadata ?? null
      })
    );
  }

  private createOrderNo(): string {
    return `BO${Date.now()}${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  }
}
