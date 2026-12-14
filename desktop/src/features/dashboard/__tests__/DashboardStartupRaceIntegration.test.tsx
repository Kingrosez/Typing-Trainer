import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { AppShell } from "../../../components/layout/AppShell";
import { ThemeProvider } from "../../../app/providers/ThemeProvider";
import Dashboard from "../Dashboard";
import { apiClient } from "../../../services/api/apiClient";
import { invoke } from "@tauri-apps/api/core";
import type { BackendConnectionInfo } from "../../../services/api/types";
import type { DashboardSummaryResponse } from "../../../services/api/dashboardTypes";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

describe("AppShell + Dashboard Cold Startup Integration (PO-DASH-RACE)", () => {
  const mockedInvoke = vi.mocked(invoke);

  const mockSummary: DashboardSummaryResponse = {
    userStatus: {
      displayName: "ColdBootUser",
      currentLevel: 3,
      currentTier: "Apprentice",
      totalXp: 420,
      xpProgressInLevel: 120,
      xpRequiredForNextLevel: 300,
      currentStreakDays: 2,
      longestStreakDays: 4,
      freezeShieldsAvailable: 1,
    },
    dailyGoal: {
      targetMinutes: 20,
      completedSecondsToday: 300,
      remainingSecondsToday: 900,
      progressPercentage: 25,
      isCompletedToday: false,
    },
    primaryMetrics: {
      bestWpm: 71.0,
      averageWpm: 62.5,
      accuracy: 97.0,
      totalPracticeSeconds: 1800,
      completedSessionCount: 4,
      currentSessionWpm: 65.0,
    },
    weeklyActivity: [],
    wpmTrend: [],
    weakKeyRecommendations: [],
    personalBests: {
      best15sWpm: 76.0,
      best60sWpm: 71.0,
      bestDevModeWpm: null,
      longestSessionSeconds: 300,
    },
    recentSessions: [],
    weakKeyOverview: {
      overallStatus: "NO_RECOMMENDATIONS",
      headline: "Ready",
      explanation: "Clean cold boot recovery.",
      weakKeyCount: 0,
      developingKeyCount: 0,
      stableKeyCount: 0,
      masteredKeyCount: 0,
    },
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    mockedInvoke.mockReset();
    // Simulate genuine cold boot where apiClient starts uninitialized
    apiClient.setConnection(null as unknown as BackendConnectionInfo);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("defers Dashboard fetch during cold delayed start_backend, avoids uninitialized apiClient error, and auto-loads live widgets once Online", async () => {
    let startBackendCalls = 0;
    let resolveStartBackend!: (info: BackendConnectionInfo) => void;
    const delayedStart = new Promise<BackendConnectionInfo>((res) => {
      resolveStartBackend = res;
    });

    mockedInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_backend_connection") {
        throw new Error("Backend is not running yet");
      }
      if (cmd === "start_backend") {
        startBackendCalls += 1;
        return delayedStart;
      }
      throw new Error(`Unexpected invoke: ${cmd}`);
    });

    let summaryCalls = 0;
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/api/v1/health")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ status: "UP", application: "typing-trainer", apiVersion: "v1" }),
        } as Response;
      }
      if (url.endsWith("/api/v1/dashboard/summary")) {
        summaryCalls += 1;
        return {
          ok: true,
          status: 200,
          json: async () => mockSummary,
        } as Response;
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    });

    render(
      <MemoryRouter initialEntries={["/"]}>
        <ThemeProvider>
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/" element={<Dashboard />} />
            </Route>
          </Routes>
        </ThemeProvider>
      </MemoryRouter>
    );

    // Cold startup phase: StatusBar Checking, Dashboard skeleton active, ZERO premature /summary calls
    expect(screen.getByText("Local API: Checking")).toBeInTheDocument();
    expect(screen.getByLabelText(/Loading dashboard\.\.\./i)).toBeInTheDocument();
    expect(
      screen.queryByText(/Local backend connection has not been initialized/i)
    ).not.toBeInTheDocument();
    expect(summaryCalls).toBe(0);

    await waitFor(() => {
      expect(startBackendCalls).toBe(1);
    });

    // Complete delayed backend handshake
    resolveStartBackend({
      port: 55123,
      token: "cold-boot-token",
      baseUrl: "http://127.0.0.1:55123",
    });

    await waitFor(() => {
      expect(screen.getByText("Local API: Ready")).toBeInTheDocument();
      expect(screen.getByText("Welcome back, ColdBootUser! 👋")).toBeInTheDocument();
    });

    expect(startBackendCalls).toBe(1);
    expect(summaryCalls).toBe(1);
    expect(
      screen.queryByText(/Local backend connection has not been initialized/i)
    ).not.toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(
      "http://127.0.0.1:55123/api/v1/dashboard/summary",
      expect.any(Object)
    );
  });
});
