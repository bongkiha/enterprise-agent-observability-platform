import type { AxiosError, AxiosResponse } from "axios";
import type { ApiResponse } from "@enterprise/shared-types";

export interface NormalizedApiError {
  code: string;
  message: string;
  requestId?: string;
  status?: number;
}

// Unified error handling lets pages render backend, network, and timeout failures consistently.
export function normalizeApiError(
  error: AxiosError<ApiResponse<unknown>> | { response: AxiosResponse<ApiResponse<unknown>> }
): NormalizedApiError {
  const response = error.response;

  if (!response) {
    return {
      code: "NETWORK_ERROR",
      message: "网络异常，请稍后重试"
    };
  }

  return {
    code: String(response.data?.code ?? `HTTP_${response.status}`),
    message: response.data?.message ?? "请求失败",
    requestId: response.data?.requestId,
    status: response.status
  };
}
