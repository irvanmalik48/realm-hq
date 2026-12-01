"use client";

import type React from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  buildAbility,
  canAccessHQ,
  canScope,
  type HQAbility,
} from "@/lib/auth/ability";

export interface User {
  id: string;
  email: string;
  username: string;
  full_name: string;
  avatar_url?: string | null;
  two_factor_enabled?: boolean;
}

/** Summary of the signed-in user's HQ access, derived from their CASL rules. */
export interface AdminRole {
  id: string;
  is_superadmin: boolean;
}

export interface AuthContextType {
  user: User | null;
  /** Set when the user may use HQ at all. */
  admin: AdminRole | null;
  ability: HQAbility;
  isLoading: boolean;
  /** True when the session could not be checked because the backend is unreachable. */
  isUnavailable: boolean;
  /** True when the session is gone and the user must sign in again. */
  isSignedOut: boolean;
  logout: () => void;
  refresh: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Signs out at realm-api too, via a POST so it cannot be triggered cross-site. */
function submitSignOut() {
  const form = document.createElement("form");
  form.method = "post";
  form.action = "/auth/sign-out";
  document.body.appendChild(form);
  form.submit();
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ability, setAbility] = useState<HQAbility>(() => buildAbility([]));
  const [isLoading, setIsLoading] = useState(true);
  const [isUnavailable, setIsUnavailable] = useState(false);
  const [isSignedOut, setIsSignedOut] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        setAbility(buildAbility(Array.isArray(data.rules) ? data.rules : []));
        setIsUnavailable(false);
        setIsSignedOut(false);
      } else if (res.status === 503) {
        // Backend unreachable: keep current state rather than signing the user out
        setIsUnavailable(true);
      } else {
        setUser(null);
        setAbility(buildAbility([]));
        setIsUnavailable(false);
        setIsSignedOut(true);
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

  const admin = useMemo<AdminRole | null>(
    () =>
      user && canAccessHQ(ability)
        ? { id: user.id, is_superadmin: ability.can("manage", "all") }
        : null,
    [user, ability],
  );

  const hasPermission = useCallback(
    (perm: string): boolean => canScope(ability, perm),
    [ability],
  );

  const authContextValue = useMemo(
    () => ({
      user,
      admin,
      ability,
      isLoading,
      isUnavailable,
      isSignedOut,
      logout: submitSignOut,
      refresh,
      hasPermission,
    }),
    [
      user,
      admin,
      ability,
      isLoading,
      isUnavailable,
      isSignedOut,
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
