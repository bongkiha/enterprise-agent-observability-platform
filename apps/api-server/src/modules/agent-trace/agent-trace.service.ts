import { AppError } from "../../middlewares/error.middleware";
import { writeAuditLog } from "../audit/audit.service";
import { AgentTraceRepository } from "./agent-trace.repository";
import type {
  CreateSpanDto,
  CreateTraceDto,
  RecordToolCallDto,
  ToolCallQueryDto,
  TraceQueryDto
} from "./dto/agent-trace.dto";

// AgentTraceService is the governance boundary for trace, span, and tool-call audit writes.
export class AgentTraceService {
  constructor(private readonly repository = new AgentTraceRepository()) {}

  async createTrace(input: CreateTraceDto, requestId: string) {
    this.requireFields(input, ["tenantId", "traceId", "agentId", "taskId", "operatorId"]);
    const trace = await this.repository.createTrace(input);
    this.audit(input.tenantId, input.operatorId, "AGENT_TRACE_CREATE", "agent_trace", trace.id, requestId);
    return trace;
  }

  async createSpan(input: CreateSpanDto, requestId: string) {
    this.requireFields(input, [
      "tenantId",
      "traceId",
      "spanId",
      "agentId",
      "taskId",
      "name",
      "kind"
    ]);
    const span = await this.repository.createSpan(input);
    this.audit(input.tenantId, "system", "AGENT_TRACE_SPAN_CREATE", "agent_trace_span", span.id, requestId);
    return span;
  }

  async recordToolCall(input: RecordToolCallDto, requestId: string) {
    this.requireFields(input, [
      "tenantId",
      "agentId",
      "taskId",
      "traceId",
      "toolName",
      "inputDigest",
      "status",
      "riskLevel",
      "operatorId"
    ]);
    const toolCall = await this.repository.recordToolCall(input);
    this.audit(
      input.tenantId,
      input.operatorId,
      "AGENT_TOOL_CALL_RECORD",
      "agent_tool_call",
      toolCall.id,
      requestId
    );
    return toolCall;
  }

  async listTraces(query: TraceQueryDto) {
    this.requireFields(query, ["tenantId"]);
    return this.repository.listTraces(query);
  }

  async getTraceDetail(tenantId: string, traceId: string) {
    if (!tenantId || !traceId) {
      throw new AppError("VALIDATION_ERROR", "tenantId and traceId are required", 400);
    }

    const detail = await this.repository.getTraceDetail(tenantId, traceId);
    if (!detail.trace) {
      throw new AppError("AGENT_TRACE_NOT_FOUND", "Agent trace not found", 404);
    }

    return detail;
  }

  async listToolCalls(query: ToolCallQueryDto) {
    this.requireFields(query, ["tenantId"]);
    return this.repository.listToolCalls(query);
  }

  private requireFields<T extends object>(input: T, fields: Array<keyof T>) {
    for (const field of fields) {
      if (input[field] === undefined || input[field] === null || input[field] === "") {
        throw new AppError("VALIDATION_ERROR", `${String(field)} is required`, 400);
      }
    }
  }

  private audit(
    tenantId: string,
    operatorId: string,
    action: string,
    resourceType: string,
    resourceId: string,
    requestId: string
  ): void {
    writeAuditLog({
      tenantId,
      operatorId,
      action,
      resourceType,
      resourceId,
      requestId,
      result: "SUCCESS"
    });
  }
}

export const agentTraceService = new AgentTraceService();
