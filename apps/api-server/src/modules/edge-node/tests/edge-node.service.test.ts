import { EdgeNodeService } from "../edge-node.service";
import { EdgeNode } from "../entities/edge-node.entity";
import { EdgeNodeStatus } from "../enums/edge-node-status.enum";

class InMemoryEdgeNodeRepository {
  readonly nodes = new Map<string, EdgeNode>();
  readonly metrics: unknown[] = [];

  async findByNodeKey(nodeKey: string): Promise<EdgeNode | null> {
    return this.nodes.get(nodeKey) ?? null;
  }

  async heartbeat(input: { nodeKey: string; now: Date; lastIp?: string | null; metadata?: Record<string, unknown> }) {
    const node = this.nodes.get(input.nodeKey);
    if (!node) {
      throw new Error("node not found");
    }
    const wasOffline = node.status === EdgeNodeStatus.OFFLINE || node.status === EdgeNodeStatus.BOUND;
    node.status = EdgeNodeStatus.ONLINE;
    node.lastHeartbeatAt = input.now;
    node.offlineDetectedAt = null;
    node.lastIp = input.lastIp ?? node.lastIp;
    node.metadata = input.metadata ?? node.metadata;
    return { node, wasOffline };
  }

  async createMetric(input: unknown): Promise<any> {
    const metric = {
      id: `metric-${this.metrics.length + 1}`,
      createdAt: new Date(),
      ...input
    };
    this.metrics.push(metric);
    return metric;
  }

  async countOnlineByTenant(tenantId: string): Promise<number> {
    return [...this.nodes.values()].filter((node) => {
      return node.tenantId === tenantId && node.status === EdgeNodeStatus.ONLINE;
    }).length;
  }

  async markStaleNodesOffline(cutoff: Date): Promise<EdgeNode[]> {
    const staleNodes = [...this.nodes.values()].filter((node) => {
      return (
        node.tenantId &&
        node.status === EdgeNodeStatus.ONLINE &&
        node.lastHeartbeatAt &&
        node.lastHeartbeatAt < cutoff
      );
    });
    for (const node of staleNodes) {
      node.status = EdgeNodeStatus.OFFLINE;
      node.offlineDetectedAt = new Date();
    }
    return staleNodes;
  }
}

function createNode(patch: Partial<EdgeNode>): EdgeNode {
  return {
    id: "node-1",
    tenantId: "00000000-0000-0000-0000-000000000001",
    nodeKey: "edge-node-1",
    nodeName: "edge node 1",
    status: EdgeNodeStatus.ONLINE,
    version: "1.0.0",
    region: "cn-east",
    bindCode: "bind-1",
    lastIp: null,
    lastHeartbeatAt: new Date(),
    offlineDetectedAt: null,
    metadata: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...patch
  } as EdgeNode;
}

describe("EdgeNodeService", () => {
  it("marks stale online nodes offline", async () => {
    const repo = new InMemoryEdgeNodeRepository();
    repo.nodes.set(
      "edge-node-1",
      createNode({ lastHeartbeatAt: new Date(Date.now() - 60_000), status: EdgeNodeStatus.ONLINE })
    );
    const service = new EdgeNodeService({ repository: repo as never });

    const result = await service.detectOfflineNodes({ cutoffSeconds: 15, requestId: "test-request" });

    expect(result.offlineCount).toBe(1);
    expect(repo.nodes.get("edge-node-1")?.status).toBe(EdgeNodeStatus.OFFLINE);
  });

  it("stores metrics only for bound nodes and validates usage range", async () => {
    const repo = new InMemoryEdgeNodeRepository();
    repo.nodes.set("edge-node-1", createNode({ status: EdgeNodeStatus.ONLINE }));
    const service = new EdgeNodeService({ repository: repo as never });

    const metric = await service.reportMetric(
      { nodeKey: "edge-node-1", cpuUsage: 0.42, memoryUsage: 0.58, networkStatus: "GOOD" },
      { requestId: "test-request" }
    );

    expect(metric.cpuUsage).toBe(0.42);
    await expect(
      service.reportMetric(
        { nodeKey: "edge-node-1", cpuUsage: 2, memoryUsage: 0.58, networkStatus: "GOOD" },
        { requestId: "test-request" }
      )
    ).rejects.toThrow("cpuUsage must be between 0 and 1");
  });
});
