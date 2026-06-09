import type { Request, Response } from "express";
import { sendSuccess } from "../../middlewares/response.middleware";
import { agentTraceService } from "./agent-trace.service";
import type { ToolCallQueryDto, TraceQueryDto } from "./dto/agent-trace.dto";

function requestId(res: Response): string {
  return String(res.locals.requestId);
}

// Controllers only adapt HTTP input to service calls; trace governance stays in the service layer.
export async function createTrace(req: Request, res: Response) {
  sendSuccess(res, await agentTraceService.createTrace(req.body, requestId(res)));
}

export async function createSpan(req: Request, res: Response) {
  sendSuccess(res, await agentTraceService.createSpan(req.body, requestId(res)));
}

export async function recordToolCall(req: Request, res: Response) {
  sendSuccess(res, await agentTraceService.recordToolCall(req.body, requestId(res)));
}

export async function listTraces(req: Request, res: Response) {
  sendSuccess(res, await agentTraceService.listTraces(toTraceQuery(req)));
}

export async function getTraceDetail(req: Request, res: Response) {
  sendSuccess(
    res,
    await agentTraceService.getTraceDetail(String(req.query.tenantId), String(req.params.traceId))
  );
}

export async function listToolCalls(req: Request, res: Response) {
  sendSuccess(res, await agentTraceService.listToolCalls(toToolCallQuery(req)));
}

function queryValue(req: Request, key: string): string | undefined {
  const value = req.query[key];
  return Array.isArray(value) ? String(value[0]) : value ? String(value) : undefined;
}

function toTraceQuery(req: Request): TraceQueryDto {
  return {
    tenantId: String(queryValue(req, "tenantId") ?? ""),
    agentId: queryValue(req, "agentId"),
    taskId: queryValue(req, "taskId"),
    createdAtFrom: queryValue(req, "createdAtFrom"),
    createdAtTo: queryValue(req, "createdAtTo"),
    page: Number(queryValue(req, "page") ?? 1),
    pageSize: Number(queryValue(req, "pageSize") ?? 20)
  };
}

function toToolCallQuery(req: Request): ToolCallQueryDto {
  return {
    ...toTraceQuery(req),
    riskLevel: queryValue(req, "riskLevel") as ToolCallQueryDto["riskLevel"]
  };
}
