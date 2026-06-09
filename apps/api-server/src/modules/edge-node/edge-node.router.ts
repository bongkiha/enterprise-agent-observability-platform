import { Router, type Router as ExpressRouter } from "express";
import { authMiddleware } from "../auth/guards/auth.middleware";
import {
  bindEdgeNode,
  heartbeatEdgeNode,
  listEdgeNodes,
  registerEdgeNode,
  reportEdgeNodeMetric,
  reportEdgeNodeRiskEvent
} from "./edge-node.controller";

export const edgeNodeRouter: ExpressRouter = Router();

edgeNodeRouter.post("/register", registerEdgeNode);
edgeNodeRouter.post("/heartbeat", heartbeatEdgeNode);
edgeNodeRouter.post("/metrics", reportEdgeNodeMetric);
edgeNodeRouter.post("/risk-events", reportEdgeNodeRiskEvent);
edgeNodeRouter.get("/", authMiddleware, listEdgeNodes);
edgeNodeRouter.post("/bind", authMiddleware, bindEdgeNode);
