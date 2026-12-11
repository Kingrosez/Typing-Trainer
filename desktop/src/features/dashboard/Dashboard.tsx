import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Zap, AlertCircle, RefreshCw } from "lucide-react";
import { dashboardService } from "@/services/api/dashboardService";
import type { DashboardSummaryResponse } from "@/services/api/dashboardTypes";
import { useOptionalBackendHealth } from "@/hooks/backendHealthContext";
import { useShellStore } from "@/store/useShellStore";
import { WelcomeStatusHeader } from "./components/WelcomeStatusHeader";
import { DailyGoalCapsule } from "./components/DailyGoalCapsule";
import { PrimaryMetricCards } from "./components/PrimaryMetricCards";
import { WeeklyActivityChart } from "./components/WeeklyActivityChart";
import { WpmTrendChart } from "./components/WpmTrendChart";
import { WeakKeyHeroBanner } from "./components/WeakKeyHeroBanner";
import { QuickPracticeCards } from "./components/QuickPracticeCards";
import { GamificationProgressionWidget } from "./components/GamificationProgressionWidget";
import { PersonalBestShowcase } from "./components/PersonalBestShowcase";
import { RecentSessionsTable } from "./components/RecentSessionsTable";
import { DashboardSkeleton } from "./components/DashboardSkeleton";
import { Stylized3DEmblem, VisualAssetBoundary } from "@/components/visuals";

const DEFAULT_OFFLINE_SUMMARY: DashboardSummaryResponse = {
  userStatus: {
    displayName: "Typist",
    currentLevel: 1,
    currentTier: "Novice",
    totalXp: 0,
    xpProgressInLevel: 0,
    xpRequiredForNextLevel: 120,
    currentStreakDays: 0,
    longestStreakDays: 0,
    freezeShieldsAvailable: 0,
  },
  dailyGoal: {
    targetMinutes: 20,
    completedSecondsToday: 0,
    remainingSecondsToday: 1200,
    progressPercentage: 0,
    isCompletedToday: false,
  },
  primaryMetrics: {
    bestWpm: null,
    averageWpm: null,
    accuracy: null,
    totalPracticeSeconds: 0,
    completedSessionCount: 0,
    currentSessionWpm: null,
  },
  weeklyActivity: [],
  wpmTrend: [],
  weakKeyRecommendations: [],
  personalBests: {
    best15sWpm: null,
    best60sWpm: null,
    bestDevModeWpm: null,
    longestSessionSeconds: null,
  },
  recentSessions: [],
};

export default function Dashboard() {
  const navigate = useNavigate();
  const backendHealth = useOptionalBackendHealth();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isUpdatingGoal, setIsUpdatingGoal] = useState<boolean>(false);
  const isMountedRef = useRef<boolean>(true);
  const requestSeqRef = useRef<number>(0);
  const hasLiveSummaryRef = useRef<boolean>(false);
  const hasErrorRef = useRef<boolean>(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      requestSeqRef.current += 1;
    };
  }, []);

  const fetchDashboardData = useCallback(async () => {
    const requestId = ++requestSeqRef.current;
    hasErrorRef.current = false;
    setLoading(true);
    setError(null);
    try {
      const data = await dashboardService.getDashboardSummary();
      if (!isMountedRef.current || requestId !== requestSeqRef.current) {
        return;
      }
      hasLiveSummaryRef.current = true;
      hasErrorRef.current = false;
      setSummary(data);
      useShellStore.getState().setUserStatus(data.userStatus);
      setError(null);
    } catch (err: unknown) {
      if (!isMountedRef.current || requestId !== requestSeqRef.current) {
        return;
      }
      const message = err instanceof Error ? err.message : "Unable to reach local backend service";
      hasErrorRef.current = true;
      setError(message);
      // Fallback to default offline structure so UI remains operable
      setSummary((prev) => prev ?? DEFAULT_OFFLINE_SUMMARY);
    } finally {
      if (isMountedRef.current && requestId === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const backendState = backendHealth?.state ?? null;
  const backendError = backendHealth?.error ?? null;

  useEffect(() => {
    // Standalone mount outside AppShell (e.g., isolated unit tests): fetch immediately.
    if (backendState === null) {
      void fetchDashboardData();
      return;
    }

    // Hold in skeleton loading while AppShell completes IPC handshake & initial /health probe.
    if (backendState === "Starting") {
      hasErrorRef.current = false;
      setError(null);
      if (!hasLiveSummaryRef.current) {
        setLoading(true);
      }
      return;
    }

    // Auto-fetch on initial Online readiness or automatic recovery after Offline/Error fallback.
    if (backendState === "Online") {
      if (!hasLiveSummaryRef.current || hasErrorRef.current) {
        void fetchDashboardData();
      }
      return;
    }

    // Terminal startup failure / offline state: invalidate stale in-flight fetches & show fallback.
    if (backendState === "Offline" || backendState === "Error") {
      requestSeqRef.current += 1;
      hasErrorRef.current = true;
      setLoading(false);
      setError(backendError ?? "Unable to reach local backend service");
      setSummary((prev) => prev ?? DEFAULT_OFFLINE_SUMMARY);
    }
  }, [backendState, backendError, fetchDashboardData]);

  const handleRetryConnection = useCallback(() => {
    if (backendHealth && backendHealth.state !== "Online") {
      hasErrorRef.current = false;
      setLoading(true);
      setError(null);
      backendHealth.retry();
      return;
    }
    void fetchDashboardData();
  }, [backendHealth, fetchDashboardData]);

  const handleUpdateDailyGoal = async (targetMinutes: number) => {
    setIsUpdatingGoal(true);
    try {
      const updatedGoal = await dashboardService.updateDailyGoal({ targetMinutes });
      if (!isMountedRef.current) return;
      setSummary((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          dailyGoal: updatedGoal,
        };
      });
    } finally {
      if (isMountedRef.current) {
        setIsUpdatingGoal(false);
      }
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle="Your personalized typing command center. Pick up where you left off or jump into practice."
        actions={
          <div className="flex items-center gap-3">
            <VisualAssetBoundary assetName="Dashboard 3D Keyboard Emblem" fallbackContent={null}>
              <Stylized3DEmblem
                variant="keyboard-hero"
                size={42}
                className="hidden sm:block"
              />
            </VisualAssetBoundary>
            <Button
              onClick={() => navigate("/typing-test")}
              className="space-x-1.5 shadow-sm"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>Start Practice Test</span>
            </Button>
          </div>
        }
      />

      {/* Non-blocking Error / Offline Recovery Banner */}
      {error && (
        <div
          className="flex items-center justify-between p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-xs"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              Local backend is currently offline or synchronizing ({error}). Displaying local view.
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRetryConnection}
            disabled={loading || backendState === "Starting" || backendState === "Reconnecting"}
            className="h-7 text-xs border-amber-500/30 hover:bg-amber-500/10 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            <span>Retry Connection</span>
          </Button>
        </div>
      )}

      {/* Loading Skeleton vs Live Widgets */}
      {loading && !summary ? (
        <DashboardSkeleton />
      ) : summary ? (
        <div className="space-y-6">
          {/* Row 0: Welcome Header (W-01) & Daily Goal Capsule (W-02) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-7 xl:col-span-8 p-5 rounded-xl border border-border bg-card text-card-foreground shadow-sm">
              <WelcomeStatusHeader
                userStatus={summary.userStatus}
                completedSessionCount={summary.primaryMetrics.completedSessionCount}
              />
            </div>
            <div className="lg:col-span-5 xl:col-span-4">
              <DailyGoalCapsule
                dailyGoal={summary.dailyGoal}
                onUpdateGoal={handleUpdateDailyGoal}
                isLoading={isUpdatingGoal}
              />
            </div>
          </div>

          {/* Row 1: Four Primary Metric Cards (W-03) */}
          <PrimaryMetricCards metrics={summary.primaryMetrics} />

          {/* Row 2: Dual Telemetry Charts (W-04 & W-05) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            <WeeklyActivityChart
              weeklyActivity={summary.weeklyActivity}
              targetMinutes={summary.dailyGoal.targetMinutes}
            />
            <WpmTrendChart wpmTrend={summary.wpmTrend} />
          </div>

          {/* Row 3: Algorithmic Weak-Key Remediation Banner (W-06) */}
          <WeakKeyHeroBanner
            recommendations={summary.weakKeyRecommendations}
            completedSessionCount={summary.primaryMetrics.completedSessionCount}
            overview={summary.weakKeyOverview}
          />

          {/* Row 4: Quick Practice Portals (W-07) */}
          <QuickPracticeCards />

          {/* Row 5: Gamification Progression (W-08) & Personal Best Showcase (W-09) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            <GamificationProgressionWidget
              userStatus={summary.userStatus}
              dailyGoal={summary.dailyGoal}
            />
            <PersonalBestShowcase
              personalBests={summary.personalBests}
            />
          </div>

          {/* Row 6: Recent Practice Sessions Table (W-10) */}
          <RecentSessionsTable
            initialSessions={summary.recentSessions}
          />
        </div>
      ) : null}
    </div>
  );
}
