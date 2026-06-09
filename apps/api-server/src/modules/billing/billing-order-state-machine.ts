import { AppError } from "../../middlewares/error.middleware";
import { BillingOrderStatus } from "./enums/billing-order-status.enum";

const allowedTransitions: Record<BillingOrderStatus, BillingOrderStatus[]> = {
  [BillingOrderStatus.CREATED]: [BillingOrderStatus.PENDING_PAY, BillingOrderStatus.CANCELLED],
  [BillingOrderStatus.PENDING_PAY]: [BillingOrderStatus.PAID, BillingOrderStatus.CANCELLED],
  [BillingOrderStatus.PAID]: [BillingOrderStatus.PROVISIONING, BillingOrderStatus.REFUNDING],
  [BillingOrderStatus.PROVISIONING]: [
    BillingOrderStatus.PROVISIONED,
    BillingOrderStatus.PROVISION_FAILED
  ],
  [BillingOrderStatus.PROVISIONED]: [BillingOrderStatus.REFUNDING],
  [BillingOrderStatus.CANCELLED]: [],
  [BillingOrderStatus.PROVISION_FAILED]: [BillingOrderStatus.REFUNDING],
  [BillingOrderStatus.REFUNDING]: [BillingOrderStatus.REFUNDED],
  [BillingOrderStatus.REFUNDED]: []
};

// BillingOrderStateMachine is the single source of truth for payable order lifecycle changes.
export class BillingOrderStateMachine {
  validateTransition(fromStatus: BillingOrderStatus, toStatus: BillingOrderStatus): void {
    if (!allowedTransitions[fromStatus].includes(toStatus)) {
      throw new AppError(
        "BILLING_ORDER_INVALID_TRANSITION",
        `Cannot transition billing order from ${fromStatus} to ${toStatus}`,
        409
      );
    }
  }

  canTransition(fromStatus: BillingOrderStatus, toStatus: BillingOrderStatus): boolean {
    return allowedTransitions[fromStatus].includes(toStatus);
  }
}

export const billingOrderStateMachine = new BillingOrderStateMachine();
