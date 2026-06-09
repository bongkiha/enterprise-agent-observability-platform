import axios, { type AxiosInstance } from "axios";
import type { ApiResponse } from "@enterprise/shared-types";

export interface RequestSdkOptions {
  baseURL: string;
  getAccessToken?: () => string | null;
}

// The SDK centralizes token injection and response typing for admin web and future clients.
export function createRequestClient(options: RequestSdkOptions): AxiosInstance {
  const client = axios.create({
    baseURL: options.baseURL,
    timeout: 15000
  });

  client.interceptors.request.use((config) => {
    const token = options.getAccessToken?.();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  return client;
}

export type { ApiResponse };

