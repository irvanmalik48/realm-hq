"use client";

import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Clock,
  Compass,
  FileText,
  Globe,
  Laptop,
  Layers,
  Monitor,
  RefreshCw,
  Smartphone,
  TrendingUp,
  Users,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { VisitorGlobe } from "@/components/analytics/visitor-globe";
import { TableRowSkeleton } from "@/components/layout/table-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  isAbortError,
  useAbortableRequest,
} from "@/hooks/use-abortable-request";
import {
  buildContinuousTrend,
  type NormalizedTrendPoint,
} from "@/lib/analytics-utils";

interface TrendPoint {
  date: string;
  views: number;
  unique: number;
}

interface PageStat {
  path: string;
  views: number;
  unique: number;
}

interface PostStat {
  slug: string;
  title: string;
  views: number;
  unique: number;
}

interface ReferrerStat {
  referrer: string;
  count: number;
}

interface DeviceStat {
  device: string;
  count: number;
}

interface BrowserStat {
  browser: string;
  count: number;
}

interface CountryStat {
  country_code: string;
  country: string;
  views: number;
  unique: number;
  percentage: number;
}

interface SiteStat {
  site: string;
  views: number;
  unique: number;
}

interface RecentPageView {
  id: string;
  path: string;
  post_slug?: string;
  referrer: string;
  browser: string;
  os: string;
  created_at: string;
  site?: string;
  country_code?: string;
  country?: string;
}

interface AnalyticsStats {
  total_views: number;
  unique_visitors: number;
  views_today: number;
  views_trend: TrendPoint[];
  top_pages: PageStat[];
  top_posts: PostStat[];
  top_referrers: ReferrerStat[];
  device_stats: DeviceStat[];
  browser_stats: BrowserStat[];
  country_stats?: CountryStat[];
  site_stats?: SiteStat[];
  recent_views: RecentPageView[];
}

function getFlagEmoji(countryCode?: string): string {
  if (countryCode?.length !== 2 || countryCode === "XX") {
    return "🌐";
  }
  const codePoints = countryCode
    .toUpperCase()
    .split("")
    .map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

export default function AnalyticsPage() {
  const [period, setPeriod] = React.useState("30d");
  const [selectedSite, setSelectedSite] = React.useState("all");
  const [data, setData] = React.useState<AnalyticsStats | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const beginRequest = useAbortableRequest();

  const fetchStats = React.useCallback(
    async (showToast = false) => {
      const signal = beginRequest();
      try {
        if (showToast) setIsRefreshing(true);
        const res = await fetch(
          `/api/analytics?period=${encodeURIComponent(
            period,
          )}&site=${encodeURIComponent(selectedSite)}`,
          { signal },
        );
        if (!res.ok) throw new Error(`HTTP error ${res.status}`);
        const json = await res.json();
        setData(json);
        if (showToast) toast.success("Analytics metrics updated");
      } catch (err) {
        if (isAbortError(err)) return;
        console.error("Failed to fetch analytics:", err);
        toast.error(
          err instanceof Error ? err.message : "Failed to load analytics",
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [period, selectedSite, beginRequest],
  );

  React.useEffect(() => {
    fetchStats();
    const interval = setInterval(() => fetchStats(false), 20000); // 20s polling
    return () => clearInterval(interval);
  }, [fetchStats]);

  const [trendData, setTrendData] = React.useState<NormalizedTrendPoint[]>([]);

  React.useEffect(() => {
    if (data?.views_trend) {
      setTrendData(buildContinuousTrend(data.views_trend, period));
    }
  }, [data?.views_trend, period]);

  // Dynamically determine available telemetry sites
  const siteStats = data?.site_stats;
  const availableSites = React.useMemo(() => {
    const sites = new Set<string>();
    if (siteStats) {
      siteStats.forEach((s) => {
        if (s.site && s.site !== "unknown") sites.add(s.site);
      });
    }
    // Pre-populate with standard ecosystem sites requested by user
    sites.add("irvanma.eu.org");
    sites.add("bin.irvanma.eu.org");
    return Array.from(sites);
  }, [siteStats]);

  const topPost = data?.top_posts?.[0];

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" />
            Visitor Analytics
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Live traffic, visitor activity, and readership trends across your
            website.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Select
            value={period}
            onValueChange={(val) => {
              if (val) setPeriod(val);
            }}
          >
            <SelectTrigger className="h-9 px-3 text-xs min-w-[175px] bg-background/50 hover:bg-accent/40 transition-colors">
              <div className="flex items-center gap-1.5 truncate">
                <Clock className="size-3.5 text-muted-foreground shrink-0" />
                <span className="text-muted-foreground font-normal">
                  Range:
                </span>
                <SelectValue>
                  {(val) => {
                    const labels: Record<string, string> = {
                      "24h": "Last 24 Hours",
                      "7d": "Last 7 Days",
                      "30d": "Last 30 Days",
                      all: "All Time",
                    };
                    return (
                      <span className="font-medium text-foreground">
                        {labels[val] || val}
                      </span>
                    );
                  }}
                </SelectValue>
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="24h">Last 24 Hours</SelectItem>
              <SelectItem value="7d">Last 7 Days</SelectItem>
              <SelectItem value="30d">Last 30 Days</SelectItem>
              <SelectItem value="all">All Time</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="default"
            onClick={() => fetchStats(true)}
            disabled={isRefreshing}
            className="h-9 px-3 text-xs gap-1.5 cursor-pointer"
          >
            <RefreshCw
              data-icon="inline-start"
              className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Site Telemetry Categories */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <Button
          variant={selectedSite === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setSelectedSite("all")}
          className="h-8 px-3 text-xs gap-1.5 cursor-pointer rounded-full"
        >
          <Globe className="size-3.5" />
          <span>All Sites</span>
          {data?.total_views !== undefined && selectedSite === "all" && (
            <Badge
              variant="secondary"
              className="text-[10px] h-4 px-1.5 ml-0.5 font-mono"
            >
              {data.total_views}
            </Badge>
          )}
        </Button>

        {availableSites.map((site) => {
          const stat = data?.site_stats?.find((s) => s.site === site);
          return (
            <Button
              key={site}
              variant={selectedSite === site ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedSite(site)}
              className="h-8 px-3 text-xs gap-1.5 cursor-pointer rounded-full"
            >
              <Layers className="size-3.5" />
              <span>{site}</span>
              {stat && (
                <Badge
                  variant={selectedSite === site ? "secondary" : "outline"}
                  className="text-[10px] h-4 px-1.5 ml-0.5 font-mono"
                >
                  {stat.views}
                </Badge>
              )}
            </Button>
          );
        })}
      </div>

      {/* Top Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-xs font-medium text-muted-foreground">
              Total Pageviews
            </span>
            <Activity className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="text-2xl font-bold text-foreground">
                {data?.total_views ?? 0}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-xs font-medium text-muted-foreground">
              Unique Visitors
            </span>
            <Users className="size-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {data?.unique_visitors ?? 0}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-xs font-medium text-muted-foreground">
              Views Today
            </span>
            <TrendingUp className="size-4 text-sky-500" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="text-2xl font-bold text-sky-600 dark:text-sky-400">
                {data?.views_today ?? 0}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-xs font-medium text-muted-foreground">
              Top Article
            </span>
            <FileText className="size-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : topPost ? (
              <div className="flex flex-col">
                <span className="text-sm font-semibold truncate text-foreground">
                  {topPost.title || topPost.slug}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {topPost.views} {topPost.views === 1 ? "view" : "views"}
                </span>
              </div>
            ) : (
              <span className="text-xs text-muted-foreground">
                No visits recorded
              </span>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 3D Spinning Visitor Globe & Geographical Distribution */}
      <VisitorGlobe
        countryStats={data?.country_stats || []}
        totalViews={data?.total_views || 0}
        selectedSite={selectedSite}
      />

      {/* Traffic Trend Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold flex items-center justify-between">
            <span>Traffic Trends</span>
            <Badge variant="secondary" className="text-xs font-normal">
              {period === "24h"
                ? "Hourly"
                : period === "7d"
                  ? "Daily (7d)"
                  : "Daily"}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-2">
          {isLoading ? (
            <Skeleton className="h-[340px] w-full" />
          ) : !trendData || trendData.length === 0 ? (
            <Empty className="py-12">
              <EmptyHeader>
                <EmptyTitle>No traffic recorded</EmptyTitle>
                <EmptyDescription>
                  Pageviews from realm-reference will appear here in real-time.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={trendData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="viewsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor="var(--color-primary)"
                        stopOpacity={0.4}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--color-primary)"
                        stopOpacity={0.0}
                      />
                    </linearGradient>
                    <linearGradient id="uniqueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop
                        offset="95%"
                        stopColor="#10b981"
                        stopOpacity={0.0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis
                    dataKey="bucket"
                    stroke="#888888"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    interval={period === "24h" ? 2 : period === "30d" ? 3 : 0}
                  />
                  <YAxis
                    stroke="#888888"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--color-popover)",
                      borderColor: "var(--color-border)",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="views"
                    name="Total Pageviews"
                    stroke="var(--color-primary)"
                    fillOpacity={1}
                    fill="url(#viewsGrad)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="unique"
                    name="Unique Visitors"
                    stroke="#10b981"
                    fillOpacity={1}
                    fill="url(#uniqueGrad)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Grid: Top Pages & Top Articles */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Pages */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Compass className="size-4 text-primary" />
              <span>Top Pages</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="text-xs">Page Path</TableHead>
                  <TableHead className="text-xs text-right">Views</TableHead>
                  <TableHead className="text-xs text-right">Unique</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRowSkeleton columnCount={3} rowCount={4} />
                ) : !data?.top_pages || data.top_pages.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      className="p-6 text-center text-xs text-muted-foreground"
                    >
                      No pages tracked yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.top_pages.map((p) => (
                    <TableRow key={p.path} className="hover:bg-muted/30">
                      <TableCell className="font-mono text-xs font-medium text-foreground py-2.5">
                        {p.path}
                      </TableCell>
                      <TableCell className="text-xs text-right font-medium py-2.5">
                        {p.views}
                      </TableCell>
                      <TableCell className="text-xs text-right text-muted-foreground py-2.5">
                        {p.unique}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Top Articles */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <FileText className="size-4 text-emerald-500" />
              <span>Top Articles & Documentation</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="text-xs">Article</TableHead>
                  <TableHead className="text-xs text-right">Views</TableHead>
                  <TableHead className="text-xs text-right">Unique</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRowSkeleton columnCount={3} rowCount={4} />
                ) : !data?.top_posts || data.top_posts.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      className="p-6 text-center text-xs text-muted-foreground"
                    >
                      No article visits recorded yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.top_posts.map((post) => (
                    <TableRow key={post.slug} className="hover:bg-muted/30">
                      <TableCell className="text-xs py-2.5">
                        <Link
                          href={`/posts/${post.slug}`}
                          transitionTypes={["nav-forward"]}
                          className="font-medium text-foreground hover:text-primary transition-colors flex items-center gap-1 group"
                        >
                          <span className="truncate max-w-[240px]">
                            {post.title || post.slug}
                          </span>
                          <ArrowUpRight className="size-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                        </Link>
                      </TableCell>
                      <TableCell className="text-xs text-right font-medium py-2.5">
                        {post.views}
                      </TableCell>
                      <TableCell className="text-xs text-right text-muted-foreground py-2.5">
                        {post.unique}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Grid: Traffic Sources & Device Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Referrers */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Globe className="size-4 text-sky-500" />
              <span>Referrers & Sources</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            {!data?.top_referrers || data.top_referrers.length === 0 ? (
              <span className="text-xs text-muted-foreground py-4 text-center">
                No referrers recorded
              </span>
            ) : (
              data.top_referrers.map((ref) => (
                <div
                  key={ref.referrer}
                  className="flex items-center justify-between text-xs py-1 border-b border-border/50 last:border-none"
                >
                  <span className="truncate max-w-[200px] text-foreground font-mono">
                    {ref.referrer}
                  </span>
                  <Badge
                    variant="secondary"
                    className="text-[11px] h-5 font-normal"
                  >
                    {ref.count}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Devices */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Monitor className="size-4 text-amber-500" />
              <span>Device Category</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {!data?.device_stats || data.device_stats.length === 0 ? (
              <span className="text-xs text-muted-foreground py-4 text-center">
                No device telemetry
              </span>
            ) : (
              data.device_stats.map((dev) => (
                <div
                  key={dev.device}
                  className="flex items-center justify-between text-xs py-1 border-b border-border/50 last:border-none"
                >
                  <div className="flex items-center gap-2">
                    {dev.device === "Mobile" ? (
                      <Smartphone className="size-3.5 text-muted-foreground" />
                    ) : dev.device === "Tablet" ? (
                      <Laptop className="size-3.5 text-muted-foreground" />
                    ) : (
                      <Monitor className="size-3.5 text-muted-foreground" />
                    )}
                    <span className="font-medium text-foreground">
                      {dev.device}
                    </span>
                  </div>
                  <Badge variant="outline" className="text-[11px] h-5">
                    {dev.count}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Browsers */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Laptop className="size-4 text-indigo-500" />
              <span>Browsers</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            {!data?.browser_stats || data.browser_stats.length === 0 ? (
              <span className="text-xs text-muted-foreground py-4 text-center">
                No browser data
              </span>
            ) : (
              data.browser_stats.map((b) => (
                <div
                  key={b.browser}
                  className="flex items-center justify-between text-xs py-1 border-b border-border/50 last:border-none"
                >
                  <span className="font-medium text-foreground">
                    {b.browser}
                  </span>
                  <Badge
                    variant="secondary"
                    className="text-[11px] h-5 font-normal"
                  >
                    {b.count}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Live Recent Pageviews Feed */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Clock className="size-4 text-primary" />
            <span>Real-Time Visitor Activity</span>
          </CardTitle>
          <span className="text-xs text-muted-foreground font-mono">
            Live Stream
          </span>
        </CardHeader>
        <CardContent className="p-0">
          <Table className="min-w-[650px]">
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="text-xs">Path</TableHead>
                <TableHead className="text-xs">Referrer</TableHead>
                <TableHead className="text-xs">Client Environment</TableHead>
                <TableHead className="text-xs text-right">Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRowSkeleton columnCount={4} rowCount={5} />
              ) : !data?.recent_views || data.recent_views.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="p-6 text-center text-xs text-muted-foreground"
                  >
                    No recent visits recorded.
                  </TableCell>
                </TableRow>
              ) : (
                data.recent_views.map((visit) => {
                  const date = new Date(visit.created_at);
                  return (
                    <TableRow key={visit.id} className="hover:bg-muted/30">
                      <TableCell className="font-mono text-xs font-medium text-foreground py-2.5">
                        {visit.path}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground py-2.5 font-mono">
                        {visit.referrer}
                      </TableCell>
                      <TableCell className="text-xs py-2.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {visit.site && (
                            <Badge
                              variant="outline"
                              className="text-[10px] h-4.5 px-1.5 font-mono"
                            >
                              {visit.site}
                            </Badge>
                          )}
                          {visit.country_code && (
                            <Badge
                              variant="secondary"
                              className="text-[10px] h-4.5 px-1.5 font-mono gap-1"
                            >
                              <span>{getFlagEmoji(visit.country_code)}</span>
                              <span>{visit.country_code}</span>
                            </Badge>
                          )}
                          <Badge
                            variant="secondary"
                            className="text-[10px] h-4.5 px-1.5 font-normal"
                          >
                            {visit.browser}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="text-[10px] h-4.5 px-1.5 font-normal"
                          >
                            {visit.os}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-right text-muted-foreground py-2.5">
                        {date.toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
