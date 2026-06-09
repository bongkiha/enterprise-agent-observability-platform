import type { Request, Response } from "express";
import { sendSuccess } from "../../middlewares/response.middleware";
import { requireAuthContext, type RequestWithAuth } from "../auth/guards/auth.middleware";
import { billingOrderService } from "./billing.service";

// Billing controllers expose SaaS package order commands while service owns consistency behavior.
export async function createBillingOrder(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(
    res,
    await billingOrderService.createOrder(req.body, {
      tenantId: auth.tenantId,
      userId: auth.userId,
      requestId: String(res.locals.requestId)
    })
  );
}

export async function initiatePayment(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(
    res,
    await billingOrderService.initiatePayment(String(req.params.orderId), req.body, {
      tenantId: auth.tenantId,
      userId: auth.userId,
      requestId: String(res.locals.requestId)
    })
  );
}

export async function paymentCallback(req: Request, res: Response) {
  sendSuccess(res, await billingOrderService.handlePaymentCallback(req.body, String(res.locals.requestId)));
}
