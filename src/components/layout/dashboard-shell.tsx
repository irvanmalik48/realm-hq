"use client";

import { useRouter } from "next/navigation";
import * as React from "react";
import { AppFooter } from "@/components/layout/app-footer";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useAuth } from "@/lib/auth/auth-context";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { user, admin, isLoading, isUnavailable, refresh } = useAuth();
  const router = useRouter();
  const signedOut = !isLoading && !isUnavailable && (!user || !admin);

  // The proxy only checks that a cookie exists; the backend decides whether the session is valid.
  // When it is not (expired, revoked, not an admin), leave the dashboard instead of showing a blank page.
  React.useEffect(() => {
    if (!signedOut) return;
    const pathname = window.location.pathname;
    const from =
      pathname && pathname !== "/"
        ? `?from=${encodeURIComponent(pathname)}`
        : "";
    router.replace(`/login${from}`);
  }, [signedOut, router]);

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
