import express, { Router, type Router as ExpressRouter } from "express";
import { loadConfig } from "../../config/env";
import { authMiddleware } from "../auth/guards/auth.middleware";
import {
  bindApprovalTask,
  bindSecurityTicket,
  completeMultipart,
  initMultipart,
  instantUpload,
  uploadImage,
  uploadLocal,
  uploadPart
} from "./file-asset.controller";

export const fileAssetRouter: ExpressRouter = Router();
const config = loadConfig();

fileAssetRouter.use(authMiddleware);
fileAssetRouter.post("/instant", instantUpload);
fileAssetRouter.post("/local", express.raw({ type: "*/*", limit: config.upload.maxFileSizeBytes }), uploadLocal);
fileAssetRouter.post("/images", express.raw({ type: "*/*", limit: config.upload.maxImageSizeBytes }), uploadImage);
fileAssetRouter.post("/multipart/init", initMultipart);
fileAssetRouter.post(
  "/multipart/:uploadId/parts/:partNumber",
  express.raw({ type: "*/*", limit: config.upload.maxPartSizeBytes }),
  uploadPart
);
fileAssetRouter.post("/multipart/:uploadId/complete", completeMultipart);
fileAssetRouter.post("/security-tickets/:ticketId/attachments", bindSecurityTicket);
fileAssetRouter.post("/approvals/:approvalTaskId/attachments", bindApprovalTask);
