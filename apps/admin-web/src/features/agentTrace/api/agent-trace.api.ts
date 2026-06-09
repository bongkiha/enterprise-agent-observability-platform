import { apiRequest } from "@/api/request";
import type {
  AgentToolCallRecord,
  AgentTraceRecord,
  PageResult,
  TraceDetail,
  TraceQuery
} from "../types/agent-trace.types";

// Trace APIs keep query contracts typed for list, detail, and tool-call audit pages.
export function fetchTraceList(query: TraceQuery): Promise<PageResult<AgentTraceRecord>> {
  return apiRequest<PageResult<AgentTraceRecord>>({
    method: "GET",
    url: "/api/agent-trace/traces",
    params: query
  });
}

export function fetchTraceDetail(tenantId: string, traceId: string): Promise<TraceDetail> {
  return apiRequest<TraceDetail>({
    method: "GET",
    url: `/api/agent-trace/traces/${traceId}`,
    params: { tenantId }
  });
}

export function fetchToolCallList(query: TraceQuery): Promise<PageResult<AgentToolCallRecord>> {
  return apiRequest<PageResult<AgentToolCallRecord>>({
    method: "GET",
    url: "/api/agent-trace/tool-calls",
    params: query
  });
}

