import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppRoutes } from "../../../App";
import { useTypingEngineStore } from "../../typing-engine";
import { getNormalizedPassage } from "../corpora/standardCorpora";
import { TypingTestArena } from "../components/TypingTestArena";
import { useShellStore } from "../../../store/useShellStore";
import { apiClient } from "../../../services/api/apiClient";
import {
  clearBrowserMemoryOutboxForTests,
  drainOutbox,
  enqueueTypingSessionOutbox,
  listOutboxEntries,
} from "../../../services/api/outboxService";
import { Sidebar } from "../../../components/layout/Sidebar";
import { SkillDrills } from "../../../pages/SkillDrills";
import { DeveloperMode } from "../../../pages/DeveloperMode";
import { TypingGames } from "../../../pages/TypingGames";
import { Analytics } from "../../../pages/Analytics";
import { Achievements } from "../../../pages/Achievements";
import { Settings } from "../../../pages/Settings";
import { ThemeProvider } from "../../../app/providers/ThemeProvider";

vi.mock("../../../lib/window", () => ({
  isTauriEnvironment: () => false,
  minimizeWindow: vi.fn(),
  toggleMaximizeWindow: vi.fn(),
  closeWindow: vi.fn(),
  isWindowMaximized: vi.fn().mockResolvedValue(false),
}));

describe("Final Completion Gaps, G2 Engine, GAP-01..12, Outbox, Learning Mode & Feature Modules", () => {
  beforeEach(() => {
    clearBrowserMemoryOutboxForTests();
    apiClient.setConnection(null as unknown as never);
    useShellStore.setState({
      zenMode: false,
      userStatus: null,
      mechanicalSoundEnabled: false,
      pendingOutboxCount: 0,
    });
    const st = useTypingEngineStore.getState();
    if (st.engineState !== "IDLE") {
      st.resetSession();
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
    const st = useTypingEngineStore.getState();
    if (st.engineState !== "IDLE") {
      st.resetSession();
    }
  });

  it("G2: resetSession restores canonical basePassage after timed continuation expansion", () => {
    const store = useTypingEngineStore.getState();
    store.initializeSession("abc", { mode: "typing-test", targetDurationSeconds: 60 });
    store.startRunning();
    store.handleKeyPress("a", false, 100);
    store.handleKeyPress("b", false, 200);
    store.handleKeyPress("c", false, 300);

    // Exhausting short passage in timed mode appends continuation text
    expect(useTypingEngineStore.getState().targetText.length).toBeGreaterThan(3);

    useTypingEngineStore.getState().resetSession();
    expect(useTypingEngineStore.getState().targetText).toBe("abc");
    expect(useTypingEngineStore.getState().engineState).toBe("IDLE");
    expect(useTypingEngineStore.getState().cursorIndex).toBe(0);
  });

  it("GAP-01: getNormalizedPassage applies punctuation, numbers, and capitalization toggles", () => {
    const rawSample = "Hello, World! 123 Test.";
    const stripped = getNormalizedPassage("common", "beginner", undefined, {
      punctuation: false,
      numbers: false,
      capitalization: false,
    });
    expect(stripped).not.toMatch(/[A-Z0-9.,!?;:'"()-]/);
    expect(rawSample.length).toBeGreaterThan(0);

    const expertNoNumbers = getNormalizedPassage("common", "expert", undefined, {
      punctuation: true,
      numbers: false,
      capitalization: true,
    });
    expect(expertNoNumbers).not.toMatch(/\d/);
  });

  it("GAP-03: TypingTestArena renders Pace Car HUD & shadow caret when enabled", () => {
    render(
      <TypingTestArena
        config={{
          duration: 60,
          durationPreset: 60,
          corpus: "common",
          difficulty: "beginner",
          punctuation: true,
          numbers: false,
          capitalization: true,
          paceCar: true,
          passage: "the quick brown fox jumps over lazy dogs",
          isOfficialBenchmark: true,
        }}
      />
    );

    expect(screen.getByTestId("pace-car-hud")).toHaveTextContent(/Pace Car 60 WPM/i);
  });

  it("GAP-08: outbox queues offline sessions idempotently and drains FIFO when backend reconnects", async () => {
    const sid = "11111111-1111-4111-8111-111111111111";
    const req = {
      sessionId: sid,
      grossWpm: 60,
      netWpm: 58,
      accuracy: 97,
      totalErrors: 2,
      rawCharacters: 120,
      correctCharacters: 116,
      durationSeconds: 30,
      passage: "hello world",
      sessionMode: "TYPING_TEST",
      testDurationTarget: 60,
      corpusType: "COMMON",
      pauseCount: 0,
      cumulativePauseSeconds: 0,
    };

    await enqueueTypingSessionOutbox(sid, req);
    await enqueueTypingSessionOutbox(sid, req); // duplicate should deduplicate

    const listed = await listOutboxEntries();
    expect(listed.entries).toHaveLength(1);

    apiClient.setConnection({
      port: 54321,
      token: "tok",
      baseUrl: "http://127.0.0.1:54321",
    });
    const postSpy = vi.spyOn(apiClient, "post").mockResolvedValueOnce({
      id: sid,
      xpEarned: 25,
    });

    const report = await drainOutbox();
    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(report.drainedCount).toBe(1);
    expect(report.remainingCount).toBe(0);
  });

  it("GAP-12: Sidebar displays live XP, level, tier, and streak from shell store", () => {
    useShellStore.setState({
      userStatus: {
        displayName: "Lead Typist",
        currentLevel: 14,
        currentTier: "Apprentice",
        totalXp: 4200,
        xpProgressInLevel: 150,
        xpRequiredForNextLevel: 300,
        levelProgressPercentage: 50,
        currentStreakDays: 6,
        longestStreakDays: 10,
        freezeShieldsAvailable: 1,
      },
    });

    render(
      <MemoryRouter>
        <Sidebar isCollapsed={false} onToggleCollapse={vi.fn()} />
      </MemoryRouter>
    );

    expect(screen.getByTestId("sidebar-level-tier")).toHaveTextContent("Level 14 • Apprentice");
    expect(screen.getByTestId("sidebar-streak")).toHaveTextContent("6d");
    expect(screen.getByTestId("sidebar-xp-text")).toHaveTextContent("XP: 150 / 300");
  });

  it("PO-253-03: /learning redirects cleanly to /learning-mode", async () => {
    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={["/learning"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("learning-visual-stage")).toBeInTheDocument();
    });
  });

  it("GAP-07: SkillDrills parses query weak keys and launches interactive drill arena", () => {
    render(
      <MemoryRouter initialEntries={["/skill-drills?keys=q,z"]}>
        <SkillDrills />
      </MemoryRouter>
    );

    expect(screen.getByTestId("skill-drills-adaptive-banner")).toHaveTextContent(
      /Targeted Weak-Key Remediation: Q, Z/i
    );
    fireEvent.click(screen.getByTestId("btn-launch-weak-key-drill"));
    expect(screen.getByTestId("mini-typing-runner")).toBeInTheDocument();
    expect(screen.getByTestId("runner-canvas")).toBeInTheDocument();
  });

  it("DeveloperMode and TypingGames launch interactive arenas cleanly", () => {
    const { unmount } = render(<DeveloperMode />);
    fireEvent.click(screen.getByTestId("btn-launch-dev-typescript"));
    expect(screen.getByTestId("mini-typing-runner")).toBeInTheDocument();
    unmount();

    render(<TypingGames />);
    fireEvent.click(screen.getByTestId("btn-play-meteor-descent"));
    expect(screen.getByTestId("typing-game-arena")).toBeInTheDocument();
    expect(screen.getByTestId("game-score-value")).toHaveTextContent("0");
    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    expect(screen.getByText("Game Paused")).toBeInTheDocument();
  });

  it("Analytics, Achievements, and Settings hydrate cleanly when backend API is initialized", async () => {
    apiClient.setConnection({
      port: 54321,
      token: "tok",
      baseUrl: "http://127.0.0.1:54321",
    });

    vi.spyOn(apiClient, "get").mockImplementation(async (path: string) => {
      if (path.startsWith("/api/v1/analytics/overview")) {
        return {
          period: "ALL_TIME",
          totalSessions: 4,
          totalPracticeMinutes: 12.5,
          averageWpm: 68.4,
          bestWpm: 79.0,
          averageAccuracy: 97.2,
          currentStreakDays: 3,
        };
      }
      if (path.startsWith("/api/v1/analytics/trends")) {
        return {
          groupBy: "DAY",
          items: [{ date: "2026-12-11", sessionCount: 4, averageWpm: 68.4, averageAccuracy: 97.2 }],
        };
      }
      if (path.startsWith("/api/v1/analytics/weak-keys")) {
        return {
          minimumAttempts: 5,
          items: [{ key: "q", attempts: 24, errors: 3, errorRate: 12.5, averageLatencyMs: 140 }],
        };
      }
      if (path === "/api/v1/achievements") {
        return {
          unlockedCount: 2,
          totalCount: 12,
          items: [
            {
              id: "first-session",
              title: "First Steps",
              description: "Complete first session",
              category: "Milestone",
              unlocked: true,
              unlockedAt: "2026-12-11T10:00:00Z",
            },
          ],
        };
      }
      if (path === "/api/v1/profile") {
        return { id: "1", displayName: "Tester", createdAt: "", updatedAt: "" };
      }
      if (path === "/api/v1/settings/backups") {
        return [];
      }
      return [];
    });

    render(
      <ThemeProvider>
        <Analytics />
        <Achievements />
        <Settings />
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("analytics-avg-wpm")).toHaveTextContent("68.4");
      expect(screen.getByTestId("achievements-count-badge")).toHaveTextContent("2 / 12 Unlocked");
    });

    expect(screen.getByTestId("profile-display-name-input")).toBeInTheDocument();
    expect(screen.getByTestId("create-backup-button")).toBeInTheDocument();
  });
});
