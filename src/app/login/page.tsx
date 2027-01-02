import type { Metadata } from "next";
import { Suspense } from "react";
import { RedirectScreen } from "@/components/auth/redirect-screen";
import { DirectionalTransition } from "@/components/directional-transition";
import { safeReturnTo } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Sign in" };

type SearchParams = Promise<{ from?: string }>;

async function Redirect({ searchParams }: { searchParams: SearchParams }) {
  const { from } = await searchParams;
  return (
    <RedirectScreen
      href={`/auth/sign-in?returnTo=${encodeURIComponent(safeReturnTo(from))}`}
    />
  );
}

// Sign-in happens at Realm Accounts; this page shows where you're going on the way.
export default function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <DirectionalTransition>
      <Suspense fallback={<RedirectScreen href="/auth/sign-in" />}>
        <Redirect searchParams={searchParams} />
      </Suspense>
    </DirectionalTransition>
  );
}
