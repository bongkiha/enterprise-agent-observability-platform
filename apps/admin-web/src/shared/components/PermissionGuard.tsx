import type { ReactNode } from "react";
import { useAuthStore } from "@/features/auth/store/auth.store";

interface PermissionGuardProps {
  code?: string;
  fallback?: ReactNode;
  children: ReactNode;
}

// Permission guards control button-level rendering; backend RBAC remains the security boundary.
export function PermissionGuard({ code, fallback = null, children }: PermissionGuardProps) {
  const hasPermission = useAuthStore((state) => state.hasPermission);

  if (!hasPermission(code)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

