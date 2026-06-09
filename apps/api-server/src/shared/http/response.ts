import type { ApiResponse } from "@enterprise/shared-types";

// Unified success responses keep API contracts stable for web, mobile, and future SDK clients.
export function ok<TData>(data: TData, requestId: string): ApiResponse<TData> {
  return {
    code: 0,
    message: "success",
    data,
    requestId
  };
}

