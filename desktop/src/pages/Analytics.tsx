import { useEffect, useState } from "react";
import { useInRouterContext, useNavigate } from "react-router-dom";
import {
  Activity,
  BarChart3,
  Clock,
  Download,
  Flame,
  TrendingUp,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "../components/layout/PageHeader";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../components/ui/card";
import { EmptyState } from "../components/ui/empty-state";
import { Button } from "../components/ui/button";
import { Stylized3DEmblem, VisualAssetBoundary } from "../components/visuals";
import {
  analyticsService,
  type AnalyticsOverviewResponse,
  type AnalyticsPeriod,
  type TrendPointDto,
  type WeakKeyStatDto,
} from "../services/api/featureServices";
import { apiClient } from "../services/api/apiClient";
import { useOptionalBackendHealth } from "../hooks/backendHealthContext";

function csvCell(val: unknown): string {
  const str = String(val ?? "");
  // Prevent CSV formula injection (=, +, -, @, tab, cr)
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function Analytics() {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return <RoutedAnalytics />;
  }
  return <AnalyticsContent onStartBenchmark={() => { window.location.href = "/typing-test"; }} />;
}

function RoutedAnalytics() {
  const navigate = useNavigate();
  return <AnalyticsContent onStartBenchmark={() => navigate("/typing-test")} />;
}

function AnalyticsContent({ onStartBenchmark }: { onStartBenchmark: () => void }) {
  const backendHealth = useOptionalBackendHealth();
  const [period, setPeriod] = useState<AnalyticsPeriod>("ALL_TIME");
  const [overview, setOverview] = useState<AnalyticsOverviewResponse | null>(null);
  const [trends, setTrends] = useState<TrendPointDto[]>([]);
  const [weakKeys, setWeakKeys] = useState<WeakKeyStatDto[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!apiClient.isConnected() && backendHealth?.state !== "Online") {
      return;
    }
    if (!apiClient.isConnected()) {
      return;
    }
    let cancelled = false;
    setLoading(true);
    void Promise.all([
      analyticsService.getOverview(period),
      analyticsService.getTrends("DAY"),
      analyticsService.getWeakKeys(5),
    ])
      .then(([ov, tr, wk]) => {
        if (cancelled) return;
        setOverview(ov);
        setTrends(tr.items ?? []);
        setWeakKeys(wk.items ?? []);
      })
      .catch(() => {
        // Keep clean fallback empty state on error
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [period, backendHealth?.state]);

  const handleExportCsv = () => {
    const header = ["Date", "Sessions", "Average WPM", "Average Accuracy (%)"];
    const rows = trends.map((pt) => [
      csvCell(pt.date),
      csvCell(pt.sessionCount),
      csvCell(pt.averageWpm),
      csvCell(pt.averageAccuracy),
    ]);
    const csvContent = [header.map(csvCell).join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `typing-trainer-analytics-${period.toLowerCase()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const hasSessions = (overview?.totalSessions ?? 0) > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Performance Analytics"
        subtitle="In-depth telemetry, finger-by-finger error heatmaps, and historical SQLite performance trends."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-lg border border-border bg-secondary/40 p-0.5">
              {(
                [
                  { id: "TODAY", label: "Today" },
                  { id: "LAST_7_DAYS", label: "7D" },
                  { id: "LAST_30_DAYS", label: "30D" },
                  { id: "ALL_TIME", label: "All" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPeriod(opt.id)}
                  data-testid={`analytics-period-${opt.id}`}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    period === opt.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleExportCsv}
              disabled={!hasSessions}
              data-testid="btn-export-analytics-csv"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Export CSV
            </Button>
          </div>
        }
      />

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-mono">Average Speed</CardDescription>
            <CardTitle className="text-2xl font-bold font-mono text-foreground flex items-center justify-between">
              <span data-testid="analytics-avg-wpm">
                {overview ? overview.averageWpm.toFixed(1) : "0"}{" "}
                <span className="text-xs font-sans text-muted-foreground font-normal">WPM</span>
              </span>
              <Zap className="w-4 h-4 text-primary" />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            {overview && overview.bestWpm > 0
              ? `Best speed: ${overview.bestWpm.toFixed(1)} WPM`
              : "Complete your first session"}
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-mono">Average Accuracy</CardDescription>
            <CardTitle className="text-2xl font-bold font-mono text-foreground flex items-center justify-between">
              <span data-testid="analytics-avg-acc">
                {overview ? `${overview.averageAccuracy.toFixed(1)}%` : "0%"}
              </span>
              <Activity className="w-4 h-4 text-emerald-500" />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            Benchmark mastery target 95%+
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-mono">Completed Sessions</CardDescription>
            <CardTitle className="text-2xl font-bold font-mono text-foreground flex items-center justify-between">
              <span data-testid="analytics-total-sessions">{overview?.totalSessions ?? 0}</span>
              <BarChart3 className="w-4 h-4 text-blue-500" />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground flex items-center gap-1.5">
            <Flame className="w-3 h-3 text-amber-500" />
            <span>{overview?.currentStreakDays ?? 0}d current streak</span>
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-mono">Practice Time</CardDescription>
            <CardTitle className="text-2xl font-bold font-mono text-foreground flex items-center justify-between">
              <span data-testid="analytics-total-minutes">
                {overview ? `${overview.totalPracticeMinutes.toFixed(1)}m` : "0m"}
              </span>
              <Clock className="w-4 h-4 text-amber-500" />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            Total active keystroke duration
          </CardContent>
        </Card>
      </div>

      {/* Main Analytics Canvas */}
      {loading && (
        <div className="text-xs font-mono text-muted-foreground">Refreshing local telemetry...</div>
      )}

      {!hasSessions ? (
        <Card className="border border-border p-6">
          <EmptyState
            icon={
              <VisualAssetBoundary
                assetName="Analytics Telemetry Prism"
                fallbackContent={<TrendingUp className="w-6 h-6" />}
              >
                <Stylized3DEmblem
                  variant="analytics-prism"
                  size={40}
                  label="Performance Analytics Telemetry Prism"
                />
              </VisualAssetBoundary>
            }
            title="No Practice Telemetry Recorded Yet"
            description="Complete typing tests and drills in Practice Arenas to generate finger latency heatmaps, WPM progression curves, and error distribution charts."
            actionLabel="Start a Benchmark Test"
            onAction={onStartBenchmark}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Speed & Accuracy Chart */}
          <Card className="border border-border lg:col-span-2">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Daily WPM &amp; Accuracy Trend</CardTitle>
                <CardDescription className="text-xs">
                  Chronological net WPM progression from persisted local sessions
                </CardDescription>
              </div>
              <VisualAssetBoundary assetName="Analytics Telemetry Prism" fallbackContent={null}>
                <Stylized3DEmblem
                  variant="analytics-prism"
                  size={34}
                  label="Performance Analytics Telemetry Prism"
                />
              </VisualAssetBoundary>
            </CardHeader>
            <CardContent className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="averageWpm"
                    name="Avg WPM"
                    stroke="#3b82f6"
                    fill="#3b82f6"
                    fillOpacity={0.18}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Key Error Heatmap Breakdown */}
          <Card className="border border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Key Error Distribution</CardTitle>
              <CardDescription className="text-xs">
                Keys ranked by observed error percentage
              </CardDescription>
            </CardHeader>
            <CardContent>
              {weakKeys.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4">
                  Accumulate at least 5 keystrokes per key to render per-key error distributions.
                </p>
              ) : (
                <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                  {weakKeys.slice(0, 10).map((wk) => (
                    <div
                      key={wk.key}
                      className="flex items-center justify-between p-2 rounded-md bg-secondary/40 border border-border text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-background border border-border font-mono font-bold">
                          {wk.key === " " ? "Space" : wk.key}
                        </span>
                        <span className="text-muted-foreground font-mono">
                          {wk.attempts} opps
                        </span>
                      </div>
                      <span
                        className={`font-mono font-semibold ${
                          wk.errorRate > 8
                            ? "text-rose-500"
                            : wk.errorRate > 5
                              ? "text-amber-500"
                              : "text-emerald-500"
                        }`}
                      >
                        {wk.errorRate.toFixed(1)}% err
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export default Analytics;
