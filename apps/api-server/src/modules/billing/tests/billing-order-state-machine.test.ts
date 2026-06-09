import { BillingOrderStateMachine } from "../billing-order-state-machine";
import { BillingOrderStatus } from "../enums/billing-order-status.enum";

describe("BillingOrderStateMachine", () => {
  const stateMachine = new BillingOrderStateMachine();

  it.each([
    [BillingOrderStatus.CREATED, BillingOrderStatus.PENDING_PAY],
    [BillingOrderStatus.PENDING_PAY, BillingOrderStatus.PAID],
    [BillingOrderStatus.PENDING_PAY, BillingOrderStatus.CANCELLED],
    [BillingOrderStatus.PAID, BillingOrderStatus.PROVISIONING],
    [BillingOrderStatus.PROVISIONING, BillingOrderStatus.PROVISIONED],
    [BillingOrderStatus.PROVISION_FAILED, BillingOrderStatus.REFUNDING],
    [BillingOrderStatus.REFUNDING, BillingOrderStatus.REFUNDED]
  ])("allows %s -> %s", (from, to) => {
    expect(stateMachine.canTransition(from, to)).toBe(true);
    expect(() => stateMachine.validateTransition(from, to)).not.toThrow();
  });

  it.each([
    [BillingOrderStatus.CREATED, BillingOrderStatus.PAID],
    [BillingOrderStatus.PAID, BillingOrderStatus.CANCELLED],
    [BillingOrderStatus.CANCELLED, BillingOrderStatus.PAID],
    [BillingOrderStatus.PROVISIONED, BillingOrderStatus.PAID],
    [BillingOrderStatus.REFUNDED, BillingOrderStatus.PROVISIONING]
  ])("rejects %s -> %s", (from, to) => {
    expect(stateMachine.canTransition(from, to)).toBe(false);
    expect(() => stateMachine.validateTransition(from, to)).toThrow(
      expect.objectContaining({ code: "BILLING_ORDER_INVALID_TRANSITION" })
    );
  });
});
