"use client";

import { ArrowRight, Command, KeyRound, Loader2 } from "lucide-react";
import { useEffect } from "react";

/**
 * Full-page "taking you to Realm Accounts" screen. It forwards on its own after a
 * moment; the link is there for anyone whose browser blocks scripts.
 */
export function RedirectScreen({ href }: { href: string }) {
  useEffect(() => {
    const timer = window.setTimeout(() => window.location.replace(href), 700);
    return () => window.clearTimeout(timer);
  }, [href]);

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-background p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-radial-[at_top_right] from-primary/15 via-transparent to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:16px_16px] [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_75%)]"
      />

      <div className="flex w-full max-w-sm flex-col items-center gap-8 text-center animate-in fade-in zoom-in-95 duration-500">
        <div className="flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20 ring-1 ring-white/10">
            <Command className="size-6" aria-hidden />
          </span>
          <span className="flex items-center gap-1 text-muted-foreground">
            <span className="size-1 animate-pulse rounded-full bg-current" />
            <span className="size-1 animate-pulse rounded-full bg-current [animation-delay:150ms]" />
            <span className="size-1 animate-pulse rounded-full bg-current [animation-delay:300ms]" />
          </span>
          <span className="flex size-12 items-center justify-center rounded-2xl border border-border bg-card shadow-lg">
            <KeyRound className="size-6" aria-hidden />
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">
            Signing in to Realm HQ
          </h1>
          <p className="text-sm text-muted-foreground text-pretty">
            Taking you to Realm Accounts. Sign in once there and every Realm app
            knows it&apos;s you.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
          <output>Redirecting…</output>
        </div>

        <a
          href={href}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground/80 underline-offset-4 hover:text-foreground hover:underline"
        >
          Continue now
          <ArrowRight className="size-3.5" aria-hidden />
        </a>
      </div>
    </main>
  );
}
