import { Router, type Router as ExpressRouter } from "express";
import { authMiddleware } from "../auth/guards/auth.middleware";
import { createBillingOrder, initiatePayment, paymentCallback } from "./billing.controller";

export const billingRouter: ExpressRouter = Router();

// Protected order APIs use tenant/user claims; payment callbacks are public but idempotent.
billingRouter.post("/orders", authMiddleware, createBillingOrder);
billingRouter.post("/orders/:orderId/payments/mock", authMiddleware, initiatePayment);
billingRouter.post("/payments/callback", paymentCallback);
