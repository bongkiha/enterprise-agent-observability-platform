import { EdgeNodeStatus } from "../enums/edge-node-status.enum";

export interface RegisterEdgeNodeDto {
  nodeKey: string;
  nodeName: string;
  version?: string;
  region?: string;
  bindCode?: string;
  metadata?: Record<string, unknown>;
}

export interface BindEdgeNodeDto {
  nodeKey?: string;
  nodeId?: string;
  bindCode?: string;
  metadata?: Record<string, unknown>;
}

export interface EdgeNodeHeartbeatDto {
  nodeKey: string;
  status?: "ONLINE";
  metadata?: Record<string, unknown>;
}

export interface EdgeNodeMetricDto {
  nodeKey: string;
  cpuUsage: number;
  memoryUsage: number;
  networkStatus: "GOOD" | "DEGRADED" | "OFFLINE";
  latencyMs?: number;
  reportedAt?: string;
  metadata?: Record<string, unknown>;
}

export interface EdgeNodeRiskEventDto {
  nodeKey: string;
  riskType: string;
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  title: string;
  description?: string;
  metadata?: Record<string, unknown>;
}

export interface EdgeNodeView {
  id: string;
  tenantId: string | null;
  nodeKey: string;
  nodeName: string;
  status: EdgeNodeStatus;
  version: string | null;
  region: string | null;
  lastIp: string | null;
  lastHeartbeatAt: string | null;
  offlineDetectedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EdgeNodeMetricView {
  id: string;
  nodeId: string;
  tenantId: string;
  cpuUsage: number;
  memoryUsage: number;
  networkStatus: string;
  latencyMs: number | null;
  reportedAt: string;
}
