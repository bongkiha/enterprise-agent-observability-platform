import { create } from "zustand";
import type { AdminUser } from "../types/auth.types";

const STORAGE_KEY = "enterprise_admin_auth";

interface PersistedAuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: AdminUser | null;
  permissions: string[];
}

interface AuthState extends PersistedAuthState {
  isAuthenticated: boolean;
  setAuth: (state: PersistedAuthState) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  clearAuth: () => void;
  hasPermission: (code?: string) => boolean;
}

const initialState = readPersistedAuth();

// The auth store is the browser-side session source for route guards, request headers, and RBAC rendering.
export const useAuthStore = create<AuthState>((set, get) => ({
  ...initialState,
  isAuthenticated: Boolean(initialState.accessToken),
  setAuth: (state) => {
    writePersistedAuth(state);
    set({ ...state, isAuthenticated: Boolean(state.accessToken) });
  },
  setTokens: (accessToken, refreshToken) => {
    const nextState = { ...get(), accessToken, refreshToken };
    writePersistedAuth(nextState);
    set({ accessToken, refreshToken, isAuthenticated: true });
  },
  clearAuth: () => {
    window.localStorage.removeItem(STORAGE_KEY);
    set({
      accessToken: null,
      refreshToken: null,
      user: null,
      permissions: [],
      isAuthenticated: false
    });
  },
  hasPermission: (code) => {
    if (!code) {
      return true;
    }

    return get().permissions.includes(code);
  }
}));

function readPersistedAuth(): PersistedAuthState {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return emptyAuthState();
  }

  try {
    return { ...emptyAuthState(), ...JSON.parse(raw) };
  } catch {
    return emptyAuthState();
  }
}

function writePersistedAuth(state: PersistedAuthState): void {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      accessToken: state.accessToken,
      refreshToken: state.refreshToken,
      user: state.user,
      permissions: state.permissions
    })
  );
}

function emptyAuthState(): PersistedAuthState {
  return {
    accessToken: null,
    refreshToken: null,
    user: null,
    permissions: []
  };
}

