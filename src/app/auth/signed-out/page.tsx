import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Signed out" };

type SearchParams = Promise<{ error?: string }>;

async function SignedOutCard({ searchParams }: { searchParams: SearchParams }) {
  const { error } = await searchParams;
  const failed = error === "sign-in-failed";
  return (
    <AuthCard
      title={failed ? "Sign-in did not finish" : "You're signed out"}
      description={
        failed
          ? "The sign-in expired or was started in another tab. Try again."
          : "Your Realm session has ended in every app that used it."
      }
    >
      <Link
        href="/auth/sign-in"
        prefetch={false}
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
    <Suspense>
      <SignedOutCard searchParams={searchParams} />
    </Suspense>
  );
}
