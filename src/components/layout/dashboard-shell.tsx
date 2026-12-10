"use client";

import * as React from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { AppFooter } from "@/components/layout/app-footer";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Button } from "@/components/ui/button";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useAuth } from "@/lib/auth/auth-context";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const {
    user,
    admin,
    isLoading,
    isUnavailable,
    isSignedOut,
    refresh,
    logout,
  } = useAuth();

  // realm-api rejected the session (revoked, expired): sign in again. A full navigation
  // goes to /login, which shows the redirect screen before leaving for Realm Accounts.
  React.useEffect(() => {
    if (isLoading || isUnavailable || !isSignedOut) return;
    const pathname = window.location.pathname + window.location.search;
    window.location.assign(
      `/login?from=${encodeURIComponent(pathname || "/")}`,
    );
  }, [isLoading, isUnavailable, isSignedOut]);

  // Signed in, but nothing in the user's rules grants HQ.
  if (!isLoading && user && !admin) {
    return (
      <AuthCard
        title="No access to HQ"
        description={`You're signed in as @${user.username}, but your account has no HQ permissions. Ask a Realm administrator to grant them in Realm Accounts.`}
      >
        <Button variant="outline" className="w-full" onClick={logout}>
          Sign out
        </Button>
      </AuthCard>
    );
  }

  if (isUnavailable && !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm text-muted-foreground">
          The authentication service is temporarily unavailable.
        </p>
        <button
          type="button"
          className="text-sm underline underline-offset-4"
          onClick={() => void refresh()}
        >
          Try again
        </button>
      </div>
    );
  }

  if (!user || !admin) {
    return null;
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background text-foreground">
        <AppSidebar />
        <SidebarInset className="flex flex-col flex-1 min-w-0">
          <AppHeader />
          <div className="flex-1 flex flex-col min-h-0">
            <main className="flex-1 p-3 sm:p-4 md:p-6 lg:p-8 overflow-x-hidden">
              {children}
            </main>
            <AppFooter />
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
