import { apiRequest } from "@/api/request";
import type { AuthResult, LoginRequest } from "../types/auth.types";

// Auth APIs map frontend login actions to the backend unified AuthModule contract.
export function loginByPassword(payload: LoginRequest): Promise<AuthResult> {
  return apiRequest<AuthResult>({
    method: "POST",
    url: "/api/auth/login/password",
    data: payload
  });
}

