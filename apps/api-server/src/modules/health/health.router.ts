import { Router, type Router as ExpressRouter } from "express";
import { getHealth } from "./health.controller";

export const healthRouter: ExpressRouter = Router();

// The health route is public because infrastructure needs it before authentication is available.
healthRouter.get("/", getHealth);
