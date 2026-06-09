import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "@/features/auth/store/auth.store";

interface ProtectedRouteProps {
  permissionCode?: string;
  children: ReactNode;
}

// Route guards enforce login and permission checks before protected admin pages render.
export function ProtectedRoute({ permissionCode, children }: ProtectedRouteProps) {
  const location = useLocation();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const hasPermission = useAuthStore((state) => state.hasPermission);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!hasPermission(permissionCode)) {
    return <Navigate to="/403" replace />;
  }

  return children;
}

