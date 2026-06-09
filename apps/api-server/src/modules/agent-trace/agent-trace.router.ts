import { Router, type Router as ExpressRouter } from "express";
import {
  createSpan,
  createTrace,
  getTraceDetail,
  listToolCalls,
  listTraces,
  recordToolCall
} from "./agent-trace.controller";

export const agentTraceRouter: ExpressRouter = Router();

// Trace APIs support runtime writes and admin audit queries.
agentTraceRouter.post("/traces", createTrace);
agentTraceRouter.get("/traces", listTraces);
agentTraceRouter.get("/traces/:traceId", getTraceDetail);
agentTraceRouter.post("/spans", createSpan);
agentTraceRouter.post("/tool-calls", recordToolCall);
agentTraceRouter.get("/tool-calls", listToolCalls);

