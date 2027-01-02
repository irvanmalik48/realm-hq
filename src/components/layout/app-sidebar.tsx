"use client";

import {
  Activity,
  BarChart3,
  Command,
  FileCode,
  FileText,
  HardDrive,
  Heart,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageSquare,
  Settings,
  ShieldCheck,
  Terminal,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { ThemeToggleButton } from "@/components/ui/theme-toggle-button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/lib/auth/auth-context";

interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  superadminOnly?: boolean;
  permission?: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: "General",
    items: [
      {
        title: "Overview",
        href: "/",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "Content",
    items: [
      {
        title: "Posts",
        href: "/posts",
        icon: FileText,
      },
      {
        title: "Pastebin",
        href: "/pastes",
        icon: FileCode,
      },
      {
        title: "Messages",
        href: "/messages",
        icon: Mail,
      },
      {
        title: "Comments",
        href: "/comments",
        icon: MessageSquare,
      },
      {
        title: "Reactions",
        href: "/reactions",
        icon: Heart,
      },
    ],
  },
  {
    label: "Health & Activity",
    items: [
      {
        title: "Analytics",
        href: "/analytics",
        icon: BarChart3,
      },
      {
        title: "System Health",
        href: "/telemetry",
        icon: Activity,
      },
      {
        title: "System Logs",
        href: "/logs",
        icon: Terminal,
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        title: "Users",
        href: "/users",
        icon: Users,
        permission: "users:read",
      },
      {
        title: "Administrators",
        href: "/admins",
        icon: ShieldCheck,
        superadminOnly: true,
      },
      {
        title: "Files & Media",
        href: "/storage",
        icon: HardDrive,
      },
      {
        title: "API Keys",
        href: "/tokens",
        icon: KeyRound,
      },
      {
        title: "Settings",
        href: "/settings",
        icon: Settings,
      },
    ],
  },
];

const navItemOrder = navGroups.flatMap((group) =>
  group.items.map((i) => i.href),
);

function getSidebarTransitionTypes(
  currentPathname: string,
  targetHref: string,
): string[] {
  if (targetHref === currentPathname) {
    return [];
  }
  if (targetHref === "/") {
    return ["nav-back"];
  }
  if (currentPathname.startsWith(`${targetHref}/`)) {
    return ["nav-back"];
  }
  if (targetHref.startsWith(`${currentPathname}/`)) {
    return ["nav-forward"];
  }

  const currentIndex = navItemOrder.indexOf(
    navItemOrder.find((h) =>
      h === "/" ? currentPathname === "/" : currentPathname.startsWith(h),
    ) || "",
  );
  const targetIndex = navItemOrder.indexOf(targetHref);

  if (currentIndex !== -1 && targetIndex !== -1) {
    return targetIndex < currentIndex ? ["nav-back"] : ["nav-forward"];
  }

  return ["nav-forward"];
}

function SidebarNavItems({
  handleNavClick,
  admin,
  hasPermission,
}: {
  handleNavClick: React.MouseEventHandler<HTMLElement>;
  admin: ReturnType<typeof useAuth>["admin"];
  hasPermission: ReturnType<typeof useAuth>["hasPermission"];
}) {
  const pathname = usePathname();

  return (
    <>
      {navGroups.map((group) => {
        const visibleItems = group.items.filter((item) => {
          if (item.superadminOnly && !admin?.is_superadmin) {
            return false;
          }
          if (item.permission && !hasPermission(item.permission)) {
            return false;
          }
          return true;
        });

        if (visibleItems.length === 0) return null;

        return (
          <SidebarGroup
            key={group.label}
            className="p-2 py-1.5 group-data-[collapsible=icon]:p-2 group-data-[collapsible=icon]:py-1"
          >
            <SidebarGroupLabel className="text-[11px] font-medium tracking-wider uppercase text-muted-foreground/80 px-2 mb-1">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1 group-data-[collapsible=icon]:items-center">
                {visibleItems.map((item) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);
                  const Icon = item.icon;

                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        isActive={isActive}
                        tooltip={item.title}
                        onClick={handleNavClick}
                        render={
                          <Link
                            href={item.href}
                            transitionTypes={getSidebarTransitionTypes(
                              pathname,
                              item.href,
                            )}
                          />
                        }
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                      {isActive ? (
                        <React.ViewTransition
                          name="sidebar-active"
                          share="nav-bar"
                          default="none"
                        >
                          <span
                            aria-hidden
                            className="pointer-events-none absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary"
                          />
                        </React.ViewTransition>
                      ) : null}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        );
      })}
    </>
  );
}

function SidebarNavFallback({
  handleNavClick,
  admin,
  hasPermission,
}: {
  handleNavClick: React.MouseEventHandler<HTMLElement>;
  admin: ReturnType<typeof useAuth>["admin"];
  hasPermission: ReturnType<typeof useAuth>["hasPermission"];
}) {
  return (
    <>
      {navGroups.map((group) => {
        const visibleItems = group.items.filter((item) => {
          if (item.superadminOnly && !admin?.is_superadmin) {
            return false;
          }
          if (item.permission && !hasPermission(item.permission)) {
            return false;
          }
          return true;
        });

        if (visibleItems.length === 0) return null;

        return (
          <SidebarGroup
            key={group.label}
            className="p-2 py-1.5 group-data-[collapsible=icon]:p-2 group-data-[collapsible=icon]:py-1"
          >
            <SidebarGroupLabel className="text-[11px] font-medium tracking-wider uppercase text-muted-foreground/80 px-2 mb-1">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1 group-data-[collapsible=icon]:items-center">
                {visibleItems.map((item) => {
                  const Icon = item.icon;

                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        isActive={false}
                        tooltip={item.title}
                        onClick={handleNavClick}
                        render={
                          <Link
                            href={item.href}
                            transitionTypes={["nav-forward"]}
                          />
                        }
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        );
      })}
    </>
  );
}

export function AppSidebar() {
  const { user, admin, logout, hasPermission } = useAuth();
  const { state, isMobile, setOpenMobile } = useSidebar();

  // SidebarProvider closes the panel when the page changes; this is for the page already open
  const handleNavClick = React.useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      const link = event.currentTarget.closest("a");
      if (isMobile && link?.pathname === window.location.pathname) {
        setOpenMobile(false);
      }
    },
    [isMobile, setOpenMobile],
  );

  return (
    <Sidebar collapsible="icon" style={{ viewTransitionName: "site-sidebar" }}>
      <SidebarHeader className="h-16 border-b border-sidebar-border px-3 group-data-[collapsible=icon]:px-0 flex flex-col justify-center">
        <div className="flex items-center justify-between gap-3 px-1 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:justify-center">
          <div className="flex items-center gap-3">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Link
                    href="/"
                    onClick={handleNavClick}
                    transitionTypes={["nav-back"]}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm hover:opacity-90 transition-opacity"
                  >
                    <Command className="h-4 w-4" />
                  </Link>
                }
              />
              <TooltipContent
                side="right"
                align="center"
                hidden={state !== "collapsed" || isMobile}
              >
                Realm HQ
              </TooltipContent>
            </Tooltip>

            <div className="flex flex-col overflow-hidden transition-[opacity,max-width] duration-300 ease-[cubic-bezier(0.2,0,0,1)] max-w-[160px] opacity-100 group-data-[collapsible=icon]:max-w-0 group-data-[collapsible=icon]:opacity-0 pointer-events-none">
              <span className="font-semibold text-sm tracking-tight text-sidebar-foreground truncate whitespace-nowrap">
                Realm HQ
              </span>
              <span className="text-xs text-muted-foreground truncate whitespace-nowrap">
                Dashboard
              </span>
            </div>
          </div>

          {isMobile && (
            <button
              type="button"
              onClick={() => setOpenMobile(false)}
              className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground transition-colors cursor-pointer"
              aria-label="Close navigation sidebar"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="no-scrollbar">
        <React.Suspense
          fallback={
            <SidebarNavFallback
              handleNavClick={handleNavClick}
              admin={admin}
              hasPermission={hasPermission}
            />
          }
        >
          <SidebarNavItems
            handleNavClick={handleNavClick}
            admin={admin}
            hasPermission={hasPermission}
          />
        </React.Suspense>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-2 group-data-[collapsible=icon]:p-2 overflow-hidden transition-[padding] duration-300 ease-[cubic-bezier(0.2,0,0,1)]">
        <div className="flex items-center justify-between group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:gap-2 w-full transition-[gap] duration-300 ease-[cubic-bezier(0.2,0,0,1)]">
          {/* User profile / Avatar */}
          <div className="flex items-center gap-2 overflow-hidden group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:w-full">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Avatar className="h-8 w-8 rounded-lg shrink-0 cursor-default ring-1 ring-border/50">
                    <AvatarImage
                      src={user?.avatar_url || ""}
                      alt={user?.username}
                    />
                    <AvatarFallback className="rounded-lg text-xs font-medium bg-muted text-muted-foreground">
                      {user?.username?.slice(0, 2).toUpperCase() || "HQ"}
                    </AvatarFallback>
                  </Avatar>
                }
              />
              <TooltipContent
                side="right"
                align="center"
                hidden={state !== "collapsed" || isMobile}
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-medium text-xs">
                    {user?.full_name || user?.username || "Admin"}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {admin?.is_superadmin ? "Superadmin" : "Staff"}
                  </span>
                </div>
              </TooltipContent>
            </Tooltip>

            <div className="flex flex-col overflow-hidden text-left transition-[opacity,max-width] duration-300 ease-[cubic-bezier(0.2,0,0,1)] max-w-[140px] opacity-100 group-data-[collapsible=icon]:max-w-0 group-data-[collapsible=icon]:opacity-0 pointer-events-none">
              <span className="text-xs font-medium truncate text-sidebar-foreground whitespace-nowrap">
                {user?.full_name || user?.username || "Admin"}
              </span>
              <div className="flex items-center gap-1 mt-0.5 whitespace-nowrap">
                {admin?.is_superadmin ? (
                  <Badge
                    variant="outline"
                    className="text-[10px] px-1 py-0 h-4 gap-0.5 border-amber-500/40 text-amber-500 shrink-0"
                  >
                    <ShieldCheck className="h-2.5 w-2.5" /> Superadmin
                  </Badge>
                ) : (
                  <Badge
                    variant="secondary"
                    className="text-[10px] px-1 py-0 h-4 gap-0.5 shrink-0"
                  >
                    <UserCheck className="h-2.5 w-2.5" /> Staff
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Divider in collapsed mode */}
          <div className="hidden group-data-[collapsible=icon]:block w-6 h-px bg-sidebar-border my-0.5" />

          {/* Action buttons */}
          <div className="flex items-center gap-1 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:gap-1.5 group-data-[collapsible=icon]:w-full group-data-[collapsible=icon]:items-center">
            <Tooltip>
              <TooltipTrigger
                render={
                  <div>
                    <ThemeToggleButton />
                  </div>
                }
              />
              <TooltipContent
                side="right"
                align="center"
                hidden={state !== "collapsed" || isMobile}
              >
                Toggle Theme
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    onClick={logout}
                    aria-label="Sign out"
                    className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground transition-colors cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                }
              />
              <TooltipContent
                side="right"
                align="center"
                hidden={state !== "collapsed" || isMobile}
              >
                Sign out
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
