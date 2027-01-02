import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { DirectionalTransition } from "@/components/directional-transition";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Signed out" };

type SearchParams = Promise<{ error?: string }>;

async function SignedOutCard({ searchParams }: { searchParams: SearchParams }) {
  const { error } = await searchParams;
  const failed = error === "sign-in-failed";
  const unavailable = error === "unavailable";
  return (
    <AuthCard
      title={
        failed || unavailable ? "Sign-in did not finish" : "You're signed out"
      }
      description={
        unavailable
          ? "Realm sign-in cannot be reached right now. Try again in a moment."
          : failed
            ? "The sign-in expired or was started in another tab. Try again."
            : "Your Realm session has ended in every app that used it."
      }
    >
      <Link
        href="/login"
        prefetch={false}
        transitionTypes={["nav-forward"]}
        className={buttonVariants({ className: "w-full" })}
      >
        Sign in
      </Link>
    </AuthCard>
  );
}

export default function SignedOutPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <DirectionalTransition>
      <Suspense>
        <SignedOutCard searchParams={searchParams} />
      </Suspense>
    </DirectionalTransition>
  );
}
