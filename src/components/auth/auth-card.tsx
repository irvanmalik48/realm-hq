import { Command } from "lucide-react";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/** Centered card for the signed-out and no-access screens. */
export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Command className="h-4 w-4" aria-hidden />
        Realm HQ
      </div>
      <Card className="w-full max-w-sm border-border/80 bg-card/90 shadow-2xl backdrop-blur-xl">
        <CardHeader className="space-y-1">
          <CardTitle className="text-lg">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        {children ? (
          <CardFooter className="flex flex-col gap-2">{children}</CardFooter>
        ) : null}
      </Card>
    </main>
  );
}
