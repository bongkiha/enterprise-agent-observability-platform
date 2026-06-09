import { AgentTraceService } from "../agent-trace.service";
import { ToolCallRiskLevel } from "../enums/tool-call-risk-level.enum";
import { ToolCallStatus } from "../enums/tool-call-status.enum";

describe("AgentTraceService", () => {
  it("rejects trace creation when required fields are missing", async () => {
    const service = new AgentTraceService(mockRepository());

    await expect(
      service.createTrace(
        {
          tenantId: "00000000-0000-0000-0000-000000000001",
          traceId: "",
          agentId: "agent-1",
          taskId: "00000000-0000-0000-0000-000000000101",
          operatorId: "user-1"
        },
        "req-1"
      )
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("records tool calls with high-risk audit data", async () => {
    const repository = mockRepository();
    const service = new AgentTraceService(repository);

    const result = await service.recordToolCall(
      {
        tenantId: "00000000-0000-0000-0000-000000000001",
        agentId: "agent-1",
        taskId: "00000000-0000-0000-0000-000000000101",
        traceId: "trace-1",
        toolName: "payment.refund",
        inputDigest: "digest-in",
        outputDigest: "digest-out",
        latencyMs: 120,
        status: ToolCallStatus.BLOCKED,
        riskLevel: ToolCallRiskLevel.HIGH,
        sensitiveDataHit: true,
        operatorId: "user-1",
        riskReason: "sensitive_data_detected"
      },
      "req-1"
    );

    expect(repository.recordToolCall).toHaveBeenCalledWith(expect.objectContaining({ riskLevel: "HIGH" }));
    expect(result).toMatchObject({ id: "tool-call-1" });
  });

  it("requires tenantId for trace list queries", async () => {
    const service = new AgentTraceService(mockRepository());

    await expect(service.listTraces({ tenantId: "" })).rejects.toMatchObject({
      code: "VALIDATION_ERROR"
    });
  });
});

function mockRepository() {
  return {
    createTrace: jest.fn().mockResolvedValue({ id: "trace-row-1" }),
    createSpan: jest.fn().mockResolvedValue({ id: "span-row-1" }),
    recordToolCall: jest.fn().mockResolvedValue({ id: "tool-call-1" }),
    listTraces: jest.fn().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 }),
    getTraceDetail: jest.fn().mockResolvedValue({
      trace: { id: "trace-row-1" },
      spans: [],
      toolCalls: []
    }),
    listToolCalls: jest.fn().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 })
  };
}

