import { AppDataSource } from "../../config/data-source";
import { AppError } from "../../middlewares/error.middleware";
import { recordRiskEvent, setEdgeNodesOnline } from "../../middlewares/metrics.middleware";
import { broadcastEdgeNodeStatusChanged, broadcastRiskEvent } from "../../providers/websocket.provider";
import { writeAuditLog } from "../audit/audit.service";
import { RiskHitLog } from "../security-risk/entities/risk-hit-log.entity";
import type {
  BindEdgeNodeDto,
  EdgeNodeHeartbeatDto,
  EdgeNodeMetricDto,
  EdgeNodeMetricView,
  EdgeNodeRiskEventDto,
  EdgeNodeView,
  RegisterEdgeNodeDto
} from "./dto/edge-node.dto";
import { EdgeNodeMetric } from "./entities/edge-node-metric.entity";
import { EdgeNode } from "./entities/edge-node.entity";
import { EdgeNodeStatus } from "./enums/edge-node-status.enum";
import { EdgeNodeRepository } from "./edge-node.repository";

export interface EdgeNodeServicePorts {
  repository?: EdgeNodeRepository;
}

// EdgeNodeService coordinates registration, tenant binding, heartbeat, metrics and offline transitions.
export class EdgeNodeService {
  private readonly repository: EdgeNodeRepository;

  constructor(ports: EdgeNodeServicePorts = {}) {
    this.repository = ports.repository ?? new EdgeNodeRepository();
  }

  async registerNode(input: RegisterEdgeNodeDto, context: { requestId: string; ip?: string | null }): Promise<EdgeNodeView> {
    this.assertRegisterInput(input);
    const node = await this.repository.register({
      nodeKey: input.nodeKey,
      nodeName: input.nodeName,
      version: input.version,
      region: input.region,
      bindCode: input.bindCode,
      lastIp: context.ip ?? null,
      metadata: input.metadata
    });
    this.audit(node, "EDGE_NODE_REGISTER", context.requestId, "edge-node");
    return this.toNodeView(node);
  }

  async bindNode(
    input: BindEdgeNodeDto,
    context: { tenantId: string; userId: string; requestId: string }
  ): Promise<EdgeNodeView> {
    if (!input.nodeId && !input.nodeKey) {
      throw new AppError("VALIDATION_ERROR", "nodeId or nodeKey is required", 400);
    }

    const node = await this.repository.bind({
      tenantId: context.tenantId,
      operatorId: context.userId,
      nodeId: input.nodeId,
      nodeKey: input.nodeKey,
      bindCode: input.bindCode,
      requestId: context.requestId,
      metadata: input.metadata
    });
    this.audit(node, "EDGE_NODE_BIND", context.requestId, context.userId);
    await this.refreshOnlineGauge(node.tenantId);
    this.pushNodeStatus(node);
    return this.toNodeView(node);
  }

  async listNodes(context: { tenantId: string }): Promise<EdgeNodeView[]> {
    const nodes = await this.repository.list(context.tenantId);
    return nodes.map((node) => this.toNodeView(node));
  }

  async heartbeat(
    input: EdgeNodeHeartbeatDto,
    context: { requestId: string; ip?: string | null }
  ): Promise<EdgeNodeView> {
    if (!input.nodeKey) {
      throw new AppError("VALIDATION_ERROR", "nodeKey is required", 400);
    }
    const result = await this.repository.heartbeat({
      nodeKey: input.nodeKey,
      now: new Date(),
      lastIp: context.ip ?? null,
      metadata: input.metadata
    });
    if (result.wasOffline) {
      this.pushNodeStatus(result.node);
    }
    await this.refreshOnlineGauge(result.node.tenantId);
    this.audit(result.node, "EDGE_NODE_HEARTBEAT", context.requestId, "edge-node");
    return this.toNodeView(result.node);
  }

  async reportMetric(input: EdgeNodeMetricDto, context: { requestId: string }): Promise<EdgeNodeMetricView> {
    this.assertMetricInput(input);
    const node = await this.requireBoundNode(input.nodeKey);
    const metric = await this.repository.createMetric({
      tenantId: node.tenantId,
      nodeId: node.id,
      cpuUsage: input.cpuUsage,
      memoryUsage: input.memoryUsage,
      networkStatus: input.networkStatus,
      latencyMs: input.latencyMs,
      reportedAt: input.reportedAt ? new Date(input.reportedAt) : new Date(),
      metadata: input.metadata
    });
    this.audit(node, "EDGE_NODE_METRIC_REPORT", context.requestId, "edge-node");
    return this.toMetricView(metric);
  }

  async reportRiskEvent(input: EdgeNodeRiskEventDto, context: { requestId: string; ip?: string | null }) {
    if (!input.nodeKey || !input.riskType || !input.riskLevel || !input.title) {
      throw new AppError("VALIDATION_ERROR", "nodeKey, riskType, riskLevel and title are required", 400);
    }
    const node = await this.requireBoundNode(input.nodeKey);
    const log = await AppDataSource.getRepository(RiskHitLog).save(
      AppDataSource.getRepository(RiskHitLog).create({
        tenantId: node.tenantId,
        userId: null,
        ip: context.ip ?? node.lastIp ?? "edge-node",
        deviceFingerprint: node.nodeKey,
        action: "RULE_HIT",
        riskLevel: input.riskLevel,
        apiPath: "/api/edge-nodes/risk-events",
        method: "POST",
        requestId: context.requestId,
        reason: input.title,
        metadata: {
          nodeId: node.id,
          nodeKey: node.nodeKey,
          riskType: input.riskType,
          description: input.description,
          ...(input.metadata ?? {})
        }
      })
    );
    broadcastRiskEvent(node.tenantId, {
      riskEventId: log.id,
      source: "edge-node",
      nodeId: node.id,
      nodeKey: node.nodeKey,
      riskLevel: input.riskLevel,
      title: input.title
    });
    recordRiskEvent("edge-node", input.riskLevel);
    this.audit(node, "EDGE_NODE_RISK_EVENT_REPORT", context.requestId, "edge-node");
    return { id: log.id, riskLevel: log.riskLevel, title: input.title, createdAt: log.createdAt.toISOString() };
  }

  async detectOfflineNodes(input: { cutoffSeconds?: number; requestId: string }) {
    const cutoff = new Date(Date.now() - (input.cutoffSeconds ?? 15) * 1000);
    const nodes = await this.repository.markStaleNodesOffline(cutoff);
    for (const node of nodes) {
      this.audit(node, "EDGE_NODE_OFFLINE_DETECTED", input.requestId, "edge-offline-worker");
      this.pushNodeStatus(node);
      await this.refreshOnlineGauge(node.tenantId);
    }
    return { offlineCount: nodes.length, offlineNodeIds: nodes.map((node) => node.id) };
  }

  private async requireBoundNode(nodeKey: string): Promise<EdgeNode & { tenantId: string }> {
    const node = await this.repository.findByNodeKey(nodeKey);
    if (!node) {
      throw new AppError("EDGE_NODE_NOT_FOUND", "Edge node not found", 404);
    }
    if (!node.tenantId) {
      throw new AppError("EDGE_NODE_NOT_BOUND", "Edge node is not bound", 409);
    }
    return node as EdgeNode & { tenantId: string };
  }

  private assertRegisterInput(input: RegisterEdgeNodeDto): void {
    if (!input.nodeKey || !input.nodeName) {
      throw new AppError("VALIDATION_ERROR", "nodeKey and nodeName are required", 400);
    }
    if (input.nodeKey.length > 128 || input.nodeName.length > 128) {
      throw new AppError("VALIDATION_ERROR", "nodeKey and nodeName must be shorter than 128 characters", 400);
    }
  }

  private assertMetricInput(input: EdgeNodeMetricDto): void {
    if (!input.nodeKey) {
      throw new AppError("VALIDATION_ERROR", "nodeKey is required", 400);
    }
    for (const [field, value] of [
      ["cpuUsage", input.cpuUsage],
      ["memoryUsage", input.memoryUsage]
    ] as const) {
      if (typeof value !== "number" || value < 0 || value > 1) {
        throw new AppError("VALIDATION_ERROR", `${field} must be between 0 and 1`, 400);
      }
    }
    if (!["GOOD", "DEGRADED", "OFFLINE"].includes(input.networkStatus)) {
      throw new AppError("VALIDATION_ERROR", "networkStatus is invalid", 400);
    }
  }

  private audit(node: EdgeNode, action: string, requestId: string, operatorId: string): void {
    writeAuditLog({
      tenantId: node.tenantId ?? undefined,
      operatorId,
      action,
      resourceType: "edge_node",
      resourceId: node.id,
      requestId,
      result: "SUCCESS"
    });
  }

  private pushNodeStatus(node: EdgeNode): void {
    if (!node.tenantId) {
      return;
    }
    broadcastEdgeNodeStatusChanged({
      tenantId: node.tenantId,
      nodeId: node.id,
      nodeKey: node.nodeKey,
      nodeName: node.nodeName,
      status: node.status,
      lastHeartbeatAt: node.lastHeartbeatAt?.toISOString() ?? null,
      offlineDetectedAt: node.offlineDetectedAt?.toISOString() ?? null
    });
  }

  private async refreshOnlineGauge(tenantId: string | null): Promise<void> {
    if (!tenantId) {
      return;
    }
    const onlineCount = await this.repository.countOnlineByTenant(tenantId);
    setEdgeNodesOnline(tenantId, onlineCount);
  }

  private toNodeView(node: EdgeNode): EdgeNodeView {
    return {
      id: node.id,
      tenantId: node.tenantId,
      nodeKey: node.nodeKey,
      nodeName: node.nodeName,
      status: node.status,
      version: node.version,
      region: node.region,
      lastIp: node.lastIp,
      lastHeartbeatAt: node.lastHeartbeatAt?.toISOString() ?? null,
      offlineDetectedAt: node.offlineDetectedAt?.toISOString() ?? null,
      createdAt: node.createdAt.toISOString(),
      updatedAt: node.updatedAt.toISOString()
    };
  }

  private toMetricView(metric: EdgeNodeMetric): EdgeNodeMetricView {
    return {
      id: metric.id,
      nodeId: metric.nodeId,
      tenantId: metric.tenantId,
      cpuUsage: Number(metric.cpuUsage),
      memoryUsage: Number(metric.memoryUsage),
      networkStatus: metric.networkStatus,
      latencyMs: metric.latencyMs,
      reportedAt: metric.reportedAt.toISOString()
    };
  }
}

export const edgeNodeService = new EdgeNodeService();
