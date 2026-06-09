import { logger } from "../../logger/pino.logger";
import { mqPublisher } from "../mq/mq.publisher";
import { BillingOrder } from "./entities/billing-order.entity";

export interface BillingOrderProvisionEvent {
  eventType: "billing.order.provision";
  tenantId: string;
  userId: string;
  orderId: string;
  orderNo: string;
  activityId: string;
  quotaAmount: number;
  amountCents: number;
  occurredAt: string;
}

// Billing MQ events decouple payment confirmation from quota package provisioning.
export class BillingMqPublisher {
  async publishProvision(order: BillingOrder, messageId: string): Promise<void> {
    const event: BillingOrderProvisionEvent = {
      eventType: "billing.order.provision",
      tenantId: order.tenantId,
      userId: order.userId,
      orderId: order.id,
      orderNo: order.orderNo,
      activityId: order.activityId,
      quotaAmount: order.quotaAmount,
      amountCents: order.amountCents,
      occurredAt: new Date().toISOString()
    };

    try {
      await mqPublisher.publish({
        routingKey: "billing.order.provision",
        payload: event,
        messageId
      });
    } catch {
      logger.warn({ event, module: "billing" }, "rabbitmq unavailable, provision event skipped");
    }
  }
}
