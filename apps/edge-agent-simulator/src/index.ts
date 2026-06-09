interface SimulatorConfig {
  apiBaseUrl: string;
  nodeKey: string;
  nodeName: string;
  bindCode?: string;
  version: string;
  region: string;
  offlineAfterMs?: number;
  riskAfterMs?: number;
}

interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
  requestId: string;
}

const config = loadConfig();
let startedAt = Date.now();
let offline = false;
let riskSent = false;

async function main(): Promise<void> {
  console.log(`[edge-simulator] api=${config.apiBaseUrl} nodeKey=${config.nodeKey}`);
  await post("/api/edge-nodes/register", {
    nodeKey: config.nodeKey,
    nodeName: config.nodeName,
    version: config.version,
    region: config.region,
    bindCode: config.bindCode,
    metadata: { simulator: true }
  });

  await sendHeartbeat();
  setInterval(() => void tickHeartbeat(), 5_000);
  setInterval(() => void tickMetric(), 10_000);
}

async function tickHeartbeat(): Promise<void> {
  if (shouldGoOffline()) {
    if (!offline) {
      offline = true;
      console.log("[edge-simulator] offline mode enabled, heartbeat and metric reports paused");
    }
    return;
  }
  await sendHeartbeat();
}

async function tickMetric(): Promise<void> {
  if (offline) {
    return;
  }
  await sendMetric();
  if (shouldSendRisk()) {
    riskSent = true;
    await post("/api/edge-nodes/risk-events", {
      nodeKey: config.nodeKey,
      riskType: "EDGE_RUNTIME_ANOMALY",
      riskLevel: "HIGH",
      title: "Simulated edge runtime risk event",
      description: "Simulator generated a high-risk edge event for approval and ticket workflow testing.",
      metadata: { simulator: true, generatedAt: new Date().toISOString() }
    });
    console.log("[edge-simulator] risk event reported");
  }
}

async function sendHeartbeat(): Promise<void> {
  await post("/api/edge-nodes/heartbeat", {
    nodeKey: config.nodeKey,
    status: "ONLINE",
    metadata: { pid: process.pid, heartbeatAt: new Date().toISOString() }
  });
  console.log("[edge-simulator] heartbeat reported");
}

async function sendMetric(): Promise<void> {
  await post("/api/edge-nodes/metrics", {
    nodeKey: config.nodeKey,
    cpuUsage: randomUsage(0.15, 0.85),
    memoryUsage: randomUsage(0.25, 0.9),
    networkStatus: Math.random() > 0.85 ? "DEGRADED" : "GOOD",
    latencyMs: Math.floor(20 + Math.random() * 180),
    reportedAt: new Date().toISOString(),
    metadata: { simulator: true }
  });
  console.log("[edge-simulator] metric reported");
}

async function post<T = unknown>(path: string, body: object): Promise<T> {
  const response = await fetch(`${config.apiBaseUrl}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
  const payload = (await response.json()) as ApiResponse<T>;
  if (!response.ok || payload.code !== 0) {
    throw new Error(`${path} failed: ${payload.message}`);
  }
  return payload.data;
}

function randomUsage(min: number, max: number): number {
  return Number((min + Math.random() * (max - min)).toFixed(4));
}

function shouldGoOffline(): boolean {
  return Boolean(config.offlineAfterMs && Date.now() - startedAt >= config.offlineAfterMs);
}

function shouldSendRisk(): boolean {
  return Boolean(config.riskAfterMs && !riskSent && Date.now() - startedAt >= config.riskAfterMs);
}

function loadConfig(): SimulatorConfig {
  const args = new Map<string, string>();
  for (const arg of process.argv.slice(2)) {
    const [key, value] = arg.replace(/^--/, "").split("=");
    args.set(key, value ?? "true");
  }

  return {
    apiBaseUrl: args.get("api") ?? process.env.API_BASE_URL ?? "http://127.0.0.1:3000",
    nodeKey: args.get("nodeKey") ?? process.env.EDGE_NODE_KEY ?? "edge-node-simulator-001",
    nodeName: args.get("nodeName") ?? process.env.EDGE_NODE_NAME ?? "Edge Agent Simulator",
    bindCode: args.get("bindCode") ?? process.env.EDGE_BIND_CODE,
    version: args.get("version") ?? process.env.EDGE_VERSION ?? "simulator-1.0.0",
    region: args.get("region") ?? process.env.EDGE_REGION ?? "local",
    offlineAfterMs: parseOptionalSeconds(args.get("offlineAfter") ?? process.env.OFFLINE_AFTER_SECONDS),
    riskAfterMs: parseOptionalSeconds(args.get("riskAfter") ?? process.env.RISK_AFTER_SECONDS)
  };
}

function parseOptionalSeconds(value?: string): number | undefined {
  if (!value) {
    return undefined;
  }
  const seconds = Number(value);
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : undefined;
}

process.on("SIGINT", () => {
  console.log("[edge-simulator] stopped");
  process.exit(0);
});

main().catch((error) => {
  console.error("[edge-simulator] failed", error);
  process.exit(1);
});
