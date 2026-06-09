import type { NextFunction, Request, Response } from "express";
import client from "prom-client";

client.collectDefaultMetrics({
  prefix: "agent_governance_"
});

const httpRequestTotal = new client.Counter({
  name: "agent_governance_http_requests_total",
  help: "Total HTTP requests handled by the API server",
  labelNames: ["method", "route", "status"] as const
});

const httpRequestErrors = new client.Counter({
  name: "agent_governance_http_request_errors_total",
  help: "Total HTTP requests completed with 4xx or 5xx status",
  labelNames: ["method", "route", "status"] as const
});

const httpRequestDuration = new client.Histogram({
  name: "agent_governance_http_request_duration_seconds",
  help: "HTTP request latency in seconds",
  labelNames: ["method", "route", "status"] as const,
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2, 5]
});

const agentTaskTransitions = new client.Counter({
  name: "agent_governance_agent_task_transitions_total",
  help: "Agent task state transitions by target status",
  labelNames: ["status", "result"] as const
});

const agentTaskActive = new client.Gauge({
  name: "agent_governance_agent_task_active",
  help: "In-process active agent task state estimate by status",
  labelNames: ["status"] as const
});

const quotaDeductionTotal = new client.Counter({
  name: "agent_governance_quota_deduction_total",
  help: "Quota deduction attempts by result code",
  labelNames: ["code"] as const
});

const quotaDeductionAmount = new client.Counter({
  name: "agent_governance_quota_deduction_amount_total",
  help: "Total quota units deducted successfully",
  labelNames: ["tenantId"] as const
});

const rabbitMqQueueDepth = new client.Gauge({
  name: "agent_governance_rabbitmq_queue_depth",
  help: "RabbitMQ queue depth placeholder until RabbitMQ management API exporter is wired",
  labelNames: ["queue"] as const
});

const edgeNodesOnline = new client.Gauge({
  name: "agent_governance_edge_nodes_online",
  help: "Online edge node count by tenant",
  labelNames: ["tenantId"] as const
});

const riskEventsTotal = new client.Counter({
  name: "agent_governance_risk_events_total",
  help: "Risk events created by source and level",
  labelNames: ["source", "riskLevel"] as const
});

// Metrics middleware records request count and latency for Prometheus dashboards and SLOs.
export function metricsMiddleware(req: Request, res: Response, next: NextFunction) {
  const startedAt = process.hrtime.bigint();

  res.on("finish", () => {
    const durationSeconds = Number(process.hrtime.bigint() - startedAt) / 1_000_000_000;
    const route = req.route?.path ? `${req.baseUrl}${String(req.route.path)}` : req.path;
    const labels = {
      method: req.method,
      route,
      status: String(res.statusCode)
    };

    httpRequestTotal.inc(labels);
    if (res.statusCode >= 400) {
      httpRequestErrors.inc(labels);
    }
    httpRequestDuration.observe(labels, durationSeconds);
  });

  next();
}

export function recordAgentTaskTransition(status: string, result = "SUCCESS"): void {
  agentTaskTransitions.inc({ status, result });
  if (["RUNNING", "TOOL_CALLING", "WAITING_APPROVAL", "APPROVED"].includes(status)) {
    agentTaskActive.inc({ status });
  }
  if (["COMPLETED", "FAILED", "REJECTED", "CANCELLED"].includes(status)) {
    agentTaskActive.inc({ status });
  }
}

export function recordQuotaDeduction(code: string, tenantId: string, amount: number): void {
  quotaDeductionTotal.inc({ code });
  if (code === "SUCCESS") {
    quotaDeductionAmount.inc({ tenantId }, amount);
  }
}

export function setRabbitMqQueueDepthPlaceholder(queue: string, depth = 0): void {
  rabbitMqQueueDepth.set({ queue }, depth);
}

export function setEdgeNodesOnline(tenantId: string, count: number): void {
  edgeNodesOnline.set({ tenantId }, count);
}

export function recordRiskEvent(source: string, riskLevel: string): void {
  riskEventsTotal.inc({ source, riskLevel });
}

// Prometheus scrapes this endpoint through infra/prometheus/prometheus.yml.
export async function metricsHandler(_req: Request, res: Response) {
  setRabbitMqQueueDepthPlaceholder("quota.ledger.persist");
  setRabbitMqQueueDepthPlaceholder("billing.order.provision");
  setRabbitMqQueueDepthPlaceholder("chat.message.persist");
  res.setHeader("Content-Type", client.register.contentType);
  res.end(await client.register.metrics());
}
