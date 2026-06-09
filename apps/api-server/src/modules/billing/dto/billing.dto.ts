export interface CreateBillingOrderDto {
  activityId: string;
  quantity: number;
  timeoutMinutes?: number;
}

export interface InitiatePaymentDto {
  provider?: string;
}

export interface PaymentCallbackDto {
  provider?: string;
  callbackEventId: string;
  orderNo: string;
  providerPaymentNo: string;
  status: "SUCCESS" | "FAILED";
  amountCents: number;
  paidAt?: string;
}

export interface BillingOrderView {
  id: string;
  orderNo: string;
  tenantId: string;
  activityId: string;
  status: string;
  quantity: number;
  quotaAmount: number;
  amountCents: number;
  currency: string;
  paymentTimeoutAt: string;
}

export interface PaymentInitiationView {
  orderNo: string;
  provider: string;
  providerPaymentNo: string;
  amountCents: number;
  currency: string;
  checkoutUrl: string;
}
