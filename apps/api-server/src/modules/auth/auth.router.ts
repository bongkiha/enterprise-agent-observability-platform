import { Router, type Router as ExpressRouter } from "express";
import {
  confirmQrSession,
  createQrSession,
  emailCodeLogin,
  getQrSession,
  logout,
  me,
  passwordLogin,
  refreshToken,
  register,
  sendEmailCode,
  sendSmsCode,
  smsCodeLogin
} from "./auth.controller";
import { authMiddleware } from "./guards/auth.middleware";

export const authRouter: ExpressRouter = Router();

// Public auth routes create identity sessions before JWT authentication is available.
authRouter.post("/register", register);
authRouter.post("/login/password", passwordLogin);
authRouter.post("/login/email-code/send", sendEmailCode);
authRouter.post("/login/email-code", emailCodeLogin);
authRouter.post("/login/sms-code/send", sendSmsCode);
authRouter.post("/login/sms-code", smsCodeLogin);
authRouter.post("/login/qr/session", createQrSession);
authRouter.get("/login/qr/session/:sessionId", getQrSession);
authRouter.post("/login/qr/confirm", confirmQrSession);
authRouter.post("/token/refresh", refreshToken);

// Protected auth routes require a valid access token and operate on the current session context.
authRouter.post("/logout", authMiddleware, logout);
authRouter.get("/me", authMiddleware, me);

