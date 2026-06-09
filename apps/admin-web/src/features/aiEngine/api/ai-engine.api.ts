import { apiRequest } from "@/api/request";
import type {
  CloudAiEngineConfig,
  RunAgentTaskRequest,
  RunAgentTaskResult,
  UpdateCloudAiEngineConfigRequest
} from "../types/ai-engine.types";

export function getCloudAiEngineConfig(): Promise<CloudAiEngineConfig> {
  return apiRequest<CloudAiEngineConfig>({
    method: "GET",
    url: "/api/ai-engine/cloud-config"
  });
}

export function updateCloudAiEngineConfig(
  payload: UpdateCloudAiEngineConfigRequest
): Promise<CloudAiEngineConfig> {
  return apiRequest<CloudAiEngineConfig>({
    method: "PUT",
    url: "/api/ai-engine/cloud-config",
    data: payload
  });
}

export function runCloudAiEngine(payload: RunAgentTaskRequest): Promise<RunAgentTaskResult> {
  return apiRequest<RunAgentTaskResult>({
    method: "POST",
    url: "/api/ai-engine/cloud-run",
    data: payload
  });
}
