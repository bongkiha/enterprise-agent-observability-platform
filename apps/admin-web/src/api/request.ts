import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig
} from "axios";
import type { ApiResponse } from "@enterprise/shared-types";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { normalizeApiError } from "@/shared/errors/api-error";

interface RetryRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  _retryCount?: number;
  skipAuthRefresh?: boolean;
}

let refreshPromise: Promise<string | null> | null = null;

const request: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000
});

// Access tokens are injected at the request boundary so feature APIs stay free of auth plumbing.
request.interceptors.request.use((config: RetryRequestConfig) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

request.interceptors.response.use(
  (response: AxiosResponse<ApiResponse<unknown>>) => response,
  async (error: AxiosError<ApiResponse<unknown>>) => {
    const config = error.config as RetryRequestConfig | undefined;

    if (!config) {
      return Promise.reject(normalizeApiError(error));
    }

    if (error.response?.status === 401 && !config._retry && !config.skipAuthRefresh) {
      config._retry = true;
      const refreshedToken = await refreshAccessToken();

      if (refreshedToken) {
        config.headers.Authorization = `Bearer ${refreshedToken}`;
        return request(config);
      }

      useAuthStore.getState().clearAuth();
    }

    if (shouldRetry(error, config)) {
      config._retryCount = (config._retryCount ?? 0) + 1;
      await wait(300 * config._retryCount);
      return request(config);
    }

    return Promise.reject(normalizeApiError(error));
  }
);

// Generic request helper unwraps the unified backend response while preserving typed data.
export async function apiRequest<TData>(config: AxiosRequestConfig): Promise<TData> {
  const response = await request.request<ApiResponse<TData>>(config);
  const body = response.data;

  if (body.code !== 0) {
    throw normalizeApiError({ response } as AxiosError<ApiResponse<unknown>>);
  }

  return body.data as TData;
}

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken } = useAuthStore.getState();
  if (!refreshToken) {
    return null;
  }

  refreshPromise ??= axios
    .post<ApiResponse<{ accessToken: string; refreshToken: string }>>(
      `${import.meta.env.VITE_API_BASE_URL}/api/auth/token/refresh`,
      { refreshToken },
      { timeout: 10000 }
    )
    .then((response) => {
      const tokenPair = response.data.data;
      if (!tokenPair?.accessToken) {
        return null;
      }

      useAuthStore.getState().setTokens(tokenPair.accessToken, tokenPair.refreshToken);
      return tokenPair.accessToken;
    })
    .catch(() => null)
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

function shouldRetry(error: AxiosError, config: RetryRequestConfig): boolean {
  const retryCount = config._retryCount ?? 0;
  const status = error.response?.status;
  return retryCount < 2 && (!status || status >= 500);
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export { request };
