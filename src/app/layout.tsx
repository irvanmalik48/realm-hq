import type { Metadata, Viewport } from "next";

function getMetadataBase(): URL {
  const fallback = "http://localhost:3000";
  try {
    const raw =
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.NODE_ENV === "production"
        ? "https://hq.irvanma.eu.org"
        : fallback);
    return new URL(raw);
  } catch {
    return new URL(fallback);
  }
}

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  title: {
    default: "Command Centre | Realm HQ",
    template: "%s | Realm HQ",
  },
  description:
    "Unified management dashboard for Realm system performance, storage, logs, and administration.",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Realm HQ",
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  initialScale: 1,
  width: "device-width",
};

import { Geist, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { ChosenCursor } from "@/components/chosen-cursor";
import { CustomScrollbar } from "@/components/custom-scrollbar";
import { HistoryTransition } from "@/components/history-transition";
import { LenisProvider } from "@/components/lenis-provider";
import { SteadyTransition } from "@/components/steady-transition";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/auth/auth-context";
import { cn } from "@/lib/utils";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "h-full antialiased",
        geistSans.variable,
        geistMono.variable,
        "font-sans",
        inter.variable,
      )}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-background text-foreground"
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            <LenisProvider>
              <CustomScrollbar />
              <HistoryTransition />
              <SteadyTransition />
              {children}
              <Toaster richColors position="top-right" />
              <ChosenCursor />
            </LenisProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
