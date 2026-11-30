"use client";

import { useRouter } from "next/navigation";
import type React from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export interface User {
  id: string;
  email: string;
  username: string;
  full_name: string;
  avatar_url?: string | null;
  two_factor_enabled?: boolean;
}

export interface AdminRole {
  id: string;
  is_superadmin: boolean;
  permissions: string[];
}

export interface AuthContextType {
  user: User | null;
  admin: AdminRole | null;
  isLoading: boolean;
  /** True when the session could not be checked because the backend is unreachable. */
  isUnavailable: boolean;
  login: (credentials: { identifier: string; password: string }) => Promise<{
    success: boolean;
    twoFactorRequired?: boolean;
    tempToken?: string;
    error?: string;
  }>;
  verify2FA: (data: {
    tempToken: string;
    code: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [admin, setAdmin] = useState<AdminRole | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUnavailable, setIsUnavailable] = useState(false);
  const router = useRouter();

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        // HQ is admin-only: a session without an admin role is treated as signed out
        const nextAdmin = data.admin || null;
        setUser(nextAdmin ? data.user || null : null);
        setAdmin(nextAdmin);
        setIsUnavailable(false);
      } else if (res.status === 503) {
        // Backend unreachable: keep current state rather than signing the user out
        setIsUnavailable(true);
      } else {
        setUser(null);
        setAdmin(null);
        setIsUnavailable(false);
      }
    } catch {
      setIsUnavailable(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(
    async (credentials: { identifier: string; password: string }) => {
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(credentials),
        });

        if (!res.ok) {
          const errorData = await res.json().catch(() => null);
          return { success: false, error: errorData?.error || "Login failed" };
        }

        const data = await res.json().catch(() => null);
        if (!data) {
          return { success: false, error: "Empty response from server" };
        }

        if (data.two_factor_required) {
          return {
            success: true,
            twoFactorRequired: true,
            tempToken: data.temp_token,
          };
        }

        setUser(data.user);
        setAdmin(data.admin);
        return { success: true };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Network error";
        return { success: false, error: message };
      }
    },
    [],
  );

  const verify2FA = useCallback(
    async (data: { tempToken: string; code: string }) => {
      try {
        const res = await fetch("/api/auth/2fa/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            temp_token: data.tempToken,
            tempToken: data.tempToken,
            code: data.code,
          }),
        });

        if (!res.ok) {
          const errorData = await res.json().catch(() => null);
          return {
            success: false,
            error: errorData?.error || "Verification failed",
          };
        }

        const resData = await res.json().catch(() => null);
        if (!resData) {
          return { success: false, error: "Empty response from server" };
        }

        setUser(resData.user);
        setAdmin(resData.admin);
        return { success: true };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Network error";
        return { success: false, error: message };
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      setAdmin(null);
      router.push("/login", { transitionTypes: ["nav-back"] });
      // Drop cached server-rendered pages from the signed-in session
      router.refresh();
    }
  }, [router]);

  const hasPermission = useCallback(
    (perm: string): boolean => {
      if (!admin) return false;
      if (admin.is_superadmin) return true;
      // Mirror the backend's matching rules, including "category:*" wildcards
      return admin.permissions.some(
        (p) =>
          p === "*" ||
          p === perm ||
          (p.endsWith(":*") && perm.startsWith(p.slice(0, -1))),
      );
    },
    [admin],
  );

  const authContextValue = useMemo(
    () => ({
      user,
      admin,
      isLoading,
      isUnavailable,
      login,
      verify2FA,
      logout,
      refresh,
      hasPermission,
    }),
    [
      user,
      admin,
      isLoading,
      isUnavailable,
      login,
      verify2FA,
      logout,
      refresh,
      hasPermission,
    ],
  );

  return (
    <AuthContext.Provider value={authContextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
