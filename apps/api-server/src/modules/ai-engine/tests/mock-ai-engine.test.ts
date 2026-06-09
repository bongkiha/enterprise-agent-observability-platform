import { AiEngineService } from "../ai-engine.service";
import { CloudLLMEngine } from "../engines/cloud-llm-engine";
import { MockAiEngine } from "../engines/mock-ai-engine";

describe("MockAiEngine", () => {
  it("runs an agent task and blocks high-risk tool calls for approval", async () => {
    const engine = new MockAiEngine();

    const result = await engine.runAgentTask({
      tenantId: "tenant-1",
      agentId: "agent-1",
      taskId: "task-1",
      operatorId: "user-1",
      prompt: "Please inspect this secret token before payment",
      toolNames: ["payment.refund"]
    });

    expect(result.status).toBe("WAITING_APPROVAL");
    expect(result.toolCalls[0]).toMatchObject({
      toolName: "payment.refund",
      riskLevel: "HIGH",
      status: "BLOCKED"
    });
  });

  it("analyzes low-risk tool calls without approval", async () => {
    const engine = new MockAiEngine();

    const result = await engine.analyzeToolRisk({
      tenantId: "tenant-1",
      agentId: "agent-1",
      taskId: "task-1",
      traceId: "trace-1",
      operatorId: "user-1",
      toolName: "trace.search",
      inputDigest: "normal query"
    });

    expect(result).toMatchObject({
      riskLevel: "LOW",
      approvalRequired: false,
      sensitiveDataHit: false
    });
  });
});

describe("AiEngineService", () => {
  it("validates required run input fields", async () => {
    const service = new AiEngineService();

    await expect(
      service.runAgentTask(
        {
          tenantId: "tenant-1",
          agentId: "",
          taskId: "task-1",
          operatorId: "user-1",
          prompt: "hello"
        },
        "req-1"
      )
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("requires an OpenAI API key before calling the cloud engine", async () => {
    const engine = new CloudLLMEngine({
      openaiApiKey: undefined,
      openaiBaseUrl: "https://api.openai.com/v1",
      openaiModel: "gpt-5.1",
      requestTimeoutMs: 30000
    });

    await expect(
      engine.runAgentTask({
        tenantId: "tenant-1",
        agentId: "agent-1",
        taskId: "task-1",
        operatorId: "user-1",
        prompt: "hello"
      })
    ).rejects.toMatchObject({ code: "AI_ENGINE_NOT_CONFIGURED" });
  });

  it("adapts OpenAI Responses API output into the governance result shape", async () => {
    const fetchClient = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        id: "resp-1",
        output_text: "Quota status looks normal.",
        usage: {
          input_tokens: 11,
          output_tokens: 6,
          total_tokens: 17
        }
      })
    } as Response);
    const engine = new CloudLLMEngine(
      {
        openaiApiKey: "test-key",
        openaiBaseUrl: "https://api.openai.test/v1",
        openaiModel: "gpt-5.1",
        requestTimeoutMs: 30000
      },
      fetchClient as unknown as typeof fetch
    );

    const result = await engine.runAgentTask({
      tenantId: "tenant-1",
      agentId: "agent-1",
      taskId: "task-1",
      operatorId: "user-1",
      prompt: "Check tenant quota status",
      toolNames: ["trace.search"]
    });

    expect(fetchClient).toHaveBeenCalledWith(
      "https://api.openai.test/v1/responses",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          authorization: "Bearer test-key"
        })
      })
    );
    expect(result).toMatchObject({
      taskId: "task-1",
      status: "COMPLETED",
      output: "Quota status looks normal.",
      tokenUsage: {
        promptTokens: 11,
        completionTokens: 6,
        totalTokens: 17
      },
      toolCalls: [
        {
          toolName: "trace.search",
          riskLevel: "LOW",
          status: "SUCCESS"
        }
      ]
    });
    expect(result.traceId).toContain("trace_");
  });

  it("updates runtime cloud config without exposing the raw API key", () => {
    const service = new AiEngineService();

    const config = service.updateCloudConfig(
      {
        apiKey: "sk-test-runtime-secret",
        baseUrl: "https://api.openai.test/v1",
        model: "gpt-5.1",
        requestTimeoutMs: 15000
      },
      "req-config-1"
    );

    expect(config).toMatchObject({
      provider: "openai",
      baseUrl: "https://api.openai.test/v1",
      model: "gpt-5.1",
      requestTimeoutMs: 15000,
      apiKeyConfigured: true
    });
    expect(config.apiKeyPreview).toBe("sk-test...cret");
  });
});
