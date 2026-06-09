import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  getCloudAiEngineConfig,
  runCloudAiEngine,
  updateCloudAiEngineConfig
} from "../api/ai-engine.api";
import type { CloudAiEngineConfig, RunAgentTaskResult } from "../types/ai-engine.types";

interface FormState {
  apiKey: string;
  baseUrl: string;
  model: string;
  requestTimeoutMs: string;
}

const defaultForm: FormState = {
  apiKey: "",
  baseUrl: "https://api.openai.com/v1",
  model: "gpt-5.1",
  requestTimeoutMs: "30000"
};

export function AiEngineConfigPage() {
  const [config, setConfig] = useState<CloudAiEngineConfig | null>(null);
  const [form, setForm] = useState<FormState>(defaultForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [testResult, setTestResult] = useState<RunAgentTaskResult | null>(null);

  const statusText = useMemo(() => {
    if (!config) {
      return "加载中";
    }

    return config.apiKeyConfigured ? `已配置 ${config.apiKeyPreview ?? ""}` : "未配置";
  }, [config]);

  useEffect(() => {
    void loadConfig();
  }, []);

  const loadConfig = async () => {
    setLoading(true);
    setError("");

    try {
      const nextConfig = await getCloudAiEngineConfig();
      setConfig(nextConfig);
      setForm({
        apiKey: "",
        baseUrl: nextConfig.baseUrl,
        model: nextConfig.model,
        requestTimeoutMs: String(nextConfig.requestTimeoutMs)
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "加载配置失败");
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const nextConfig = await updateCloudAiEngineConfig({
        apiKey: form.apiKey.trim() || undefined,
        baseUrl: form.baseUrl.trim(),
        model: form.model.trim(),
        requestTimeoutMs: Number(form.requestTimeoutMs)
      });
      setConfig(nextConfig);
      setForm((current) => ({ ...current, apiKey: "" }));
      setMessage("配置已保存");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "保存配置失败");
    } finally {
      setSaving(false);
    }
  };

  const testConnection = async () => {
    setTesting(true);
    setError("");
    setMessage("");
    setTestResult(null);

    try {
      const result = await runCloudAiEngine({
        tenantId: "admin-console",
        agentId: "ai-engine-config-check",
        taskId: `config-check-${Date.now()}`,
        operatorId: "admin-web",
        prompt: "Return one short sentence confirming the model connection is available.",
        toolNames: ["model.connection.check"]
      });
      setTestResult(result);
      setMessage("连接测试完成");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "连接测试失败");
    } finally {
      setTesting(false);
    }
  };

  return (
    <main className="page-shell">
      <div className="page-heading">
        <p className="eyebrow">AI Engine</p>
        <h1>大模型接入配置</h1>
        <p>Provider: OpenAI compatible · Status: {statusText}</p>
      </div>

      {loading ? <div className="empty-inline">配置加载中</div> : null}
      {error ? <div className="form-error">{error}</div> : null}
      {message ? <div className="success-inline">{message}</div> : null}

      <form className="settings-form" onSubmit={saveConfig}>
        <label>
          API Key
          <input
            type="password"
            autoComplete="off"
            placeholder={config?.apiKeyConfigured ? "保持现有密钥" : "sk-..."}
            value={form.apiKey}
            onChange={(event) => setForm((current) => ({ ...current, apiKey: event.target.value }))}
          />
        </label>
        <label>
          Base URL
          <input
            value={form.baseUrl}
            onChange={(event) => setForm((current) => ({ ...current, baseUrl: event.target.value }))}
          />
        </label>
        <label>
          Model
          <input
            value={form.model}
            onChange={(event) => setForm((current) => ({ ...current, model: event.target.value }))}
          />
        </label>
        <label>
          Timeout ms
          <input
            type="number"
            min={1000}
            max={120000}
            step={1000}
            value={form.requestTimeoutMs}
            onChange={(event) =>
              setForm((current) => ({ ...current, requestTimeoutMs: event.target.value }))
            }
          />
        </label>
        <div className="action-row">
          <button type="submit" disabled={saving}>
            {saving ? "保存中" : "保存配置"}
          </button>
          <button type="button" disabled={testing || !config?.apiKeyConfigured} onClick={testConnection}>
            {testing ? "测试中" : "连接测试"}
          </button>
        </div>
      </form>

      {testResult ? (
        <section className="detail-panel">
          <h2>测试结果</h2>
          <div className="settings-result-grid">
            <span>状态</span>
            <strong>{testResult.status}</strong>
            <span>Trace ID</span>
            <strong>{testResult.traceId}</strong>
            <span>Token</span>
            <strong>{testResult.tokenUsage.totalTokens}</strong>
          </div>
          <pre className="result-output">{testResult.output}</pre>
        </section>
      ) : null}
    </main>
  );
}
