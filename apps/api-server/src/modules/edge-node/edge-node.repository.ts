import { IsNull, LessThan, Not } from "typeorm";
import { AppDataSource } from "../../config/data-source";
import { AppError } from "../../middlewares/error.middleware";
import { EdgeNodeBindRecord } from "./entities/edge-node-bind-record.entity";
import { EdgeNodeMetric } from "./entities/edge-node-metric.entity";
import { EdgeNode } from "./entities/edge-node.entity";
import { EdgeNodeStatus } from "./enums/edge-node-status.enum";

export interface RegisterNodeRecord {
  nodeKey: string;
  nodeName: string;
  version?: string;
  region?: string;
  bindCode?: string;
  lastIp?: string | null;
  metadata?: Record<string, unknown>;
}

export interface BindNodeRecord {
  tenantId: string;
  operatorId: string;
  nodeId?: string;
  nodeKey?: string;
  bindCode?: string;
  requestId: string;
  metadata?: Record<string, unknown>;
}

export interface MetricRecord {
  tenantId: string;
  nodeId: string;
  cpuUsage: number;
  memoryUsage: number;
  networkStatus: "GOOD" | "DEGRADED" | "OFFLINE";
  latencyMs?: number;
  reportedAt: Date;
  metadata?: Record<string, unknown>;
}

export class EdgeNodeRepository {
  async register(input: RegisterNodeRecord): Promise<EdgeNode> {
    const repo = AppDataSource.getRepository(EdgeNode);
    const existing = await repo.findOne({ where: { nodeKey: input.nodeKey } });
    if (existing) {
      existing.nodeName = input.nodeName;
      existing.version = input.version ?? existing.version;
      existing.region = input.region ?? existing.region;
      existing.bindCode = input.bindCode ?? existing.bindCode;
      existing.lastIp = input.lastIp ?? existing.lastIp;
      existing.metadata = input.metadata ?? existing.metadata;
      return repo.save(existing);
    }

    return repo.save(
      repo.create({
        nodeKey: input.nodeKey,
        nodeName: input.nodeName,
        version: input.version ?? null,
        region: input.region ?? null,
        bindCode: input.bindCode ?? null,
        status: EdgeNodeStatus.REGISTERED,
        lastIp: input.lastIp ?? null,
        metadata: input.metadata ?? null
      })
    );
  }

  async bind(input: BindNodeRecord): Promise<EdgeNode> {
    return AppDataSource.transaction(async (manager) => {
      const repo = manager.getRepository(EdgeNode);
      const node = input.nodeId
        ? await repo.findOne({ where: { id: input.nodeId } })
        : await repo.findOne({ where: { nodeKey: input.nodeKey } });
      if (!node) {
        throw new AppError("EDGE_NODE_NOT_FOUND", "Edge node not found", 404);
      }
      if (node.bindCode && input.bindCode && node.bindCode !== input.bindCode) {
        throw new AppError("EDGE_NODE_BIND_CODE_INVALID", "Edge node bind code is invalid", 409);
      }
      if (node.tenantId && node.tenantId !== input.tenantId) {
        throw new AppError("EDGE_NODE_ALREADY_BOUND", "Edge node is already bound to another tenant", 409);
      }

      const action = node.tenantId === input.tenantId ? "REBIND" : "BIND";
      node.tenantId = input.tenantId;
      node.status = EdgeNodeStatus.BOUND;
      node.bindCode = input.bindCode ?? node.bindCode;
      node.metadata = input.metadata ?? node.metadata;
      const saved = await repo.save(node);

      await manager.getRepository(EdgeNodeBindRecord).save(
        manager.getRepository(EdgeNodeBindRecord).create({
          tenantId: input.tenantId,
          nodeId: node.id,
          operatorId: input.operatorId,
          action,
          bindCode: input.bindCode ?? null,
          requestId: input.requestId,
          metadata: input.metadata ?? null
        })
      );
      return saved;
    });
  }

  async findByNodeKey(nodeKey: string): Promise<EdgeNode | null> {
    return AppDataSource.getRepository(EdgeNode).findOne({ where: { nodeKey } });
  }

  async list(tenantId: string): Promise<EdgeNode[]> {
    return AppDataSource.getRepository(EdgeNode).find({
      where: { tenantId },
      order: { updatedAt: "DESC" }
    });
  }

  async countOnlineByTenant(tenantId: string): Promise<number> {
    return AppDataSource.getRepository(EdgeNode).count({
      where: { tenantId, status: EdgeNodeStatus.ONLINE }
    });
  }

  async heartbeat(input: {
    nodeKey: string;
    lastIp?: string | null;
    metadata?: Record<string, unknown>;
    now: Date;
  }): Promise<{ node: EdgeNode; wasOffline: boolean }> {
    const repo = AppDataSource.getRepository(EdgeNode);
    const node = await repo.findOne({ where: { nodeKey: input.nodeKey } });
    if (!node) {
      throw new AppError("EDGE_NODE_NOT_FOUND", "Edge node not found", 404);
    }
    if (!node.tenantId) {
      throw new AppError("EDGE_NODE_NOT_BOUND", "Edge node is not bound", 409);
    }

    const wasOffline = node.status === EdgeNodeStatus.OFFLINE || node.status === EdgeNodeStatus.BOUND;
    node.status = EdgeNodeStatus.ONLINE;
    node.lastHeartbeatAt = input.now;
    node.offlineDetectedAt = null;
    node.lastIp = input.lastIp ?? node.lastIp;
    node.metadata = input.metadata ?? node.metadata;
    return { node: await repo.save(node), wasOffline };
  }

  async createMetric(input: MetricRecord): Promise<EdgeNodeMetric> {
    const repo = AppDataSource.getRepository(EdgeNodeMetric);
    return repo.save(
      repo.create({
        tenantId: input.tenantId,
        nodeId: input.nodeId,
        cpuUsage: input.cpuUsage.toFixed(4),
        memoryUsage: input.memoryUsage.toFixed(4),
        networkStatus: input.networkStatus,
        latencyMs: input.latencyMs ?? null,
        reportedAt: input.reportedAt,
        metadata: input.metadata ?? null
      })
    );
  }

  async markStaleNodesOffline(cutoff: Date): Promise<EdgeNode[]> {
    return AppDataSource.transaction(async (manager) => {
      const repo = manager.getRepository(EdgeNode);
      const staleNodes = await repo.find({
        where: {
          tenantId: Not(IsNull()),
          status: EdgeNodeStatus.ONLINE,
          lastHeartbeatAt: LessThan(cutoff)
        }
      });

      for (const node of staleNodes) {
        node.status = EdgeNodeStatus.OFFLINE;
        node.offlineDetectedAt = new Date();
      }
      return repo.save(staleNodes);
    });
  }
}
