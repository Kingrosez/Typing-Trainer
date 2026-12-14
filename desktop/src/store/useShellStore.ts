import { create } from "zustand";
import { apiClient } from "../services/api/apiClient";
import { dashboardService } from "../services/api/dashboardService";
import type { UserStatusDto } from "../services/api/dashboardTypes";
import { settingsService, type AppSettingsDto } from "../services/api/featureServices";
import { listOutboxEntries } from "../services/api/outboxService";

export type VisualRendererMode = "auto" | "3d" | "2d";

const LAYOUT_TO_BACKEND: Record<string, AppSettingsDto["keyboardLayout"]> = {
  "QWERTY • US": "US_QWERTY",
  "QWERTY • UK": "UK_QWERTY",
  "Dvorak": "DVORAK",
  "Colemak": "COLEMAK",
};

const BACKEND_TO_LAYOUT: Record<AppSettingsDto["keyboardLayout"], string> = {
  US_QWERTY: "QWERTY • US",
  UK_QWERTY: "QWERTY • UK",
  DVORAK: "Dvorak",
  COLEMAK: "Colemak",
};

const RENDERER_TO_BACKEND: Record<VisualRendererMode, AppSettingsDto["visualRendererMode"]> = {
  auto: "AUTO",
  "3d": "THREE_D",
  "2d": "TWO_D",
};

const BACKEND_TO_RENDERER: Record<AppSettingsDto["visualRendererMode"], VisualRendererMode> = {
  AUTO: "auto",
  THREE_D: "3d",
  TWO_D: "2d",
};

interface ShellState {
  isSidebarCollapsed: boolean;
  isCommandPaletteOpen: boolean;
  zenMode: boolean;
  mechanicalSoundEnabled: boolean;
  keyboardLayout: string;
  visualRendererMode: VisualRendererMode;
  showKeyboard: boolean;
  showLiveWpm: boolean;
  defaultTestDurationSeconds: number;
  reducedMotion: boolean;
  dailyPracticeGoalMinutes: number;
  userStatus: UserStatusDto | null;
  pendingOutboxCount: number;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleCommandPalette: () => void;
  setCommandPaletteOpen: (open: boolean) => void;
  toggleZenMode: () => void;
  setZenMode: (enabled: boolean) => void;
  toggleMechanicalSound: () => void;
  setMechanicalSoundEnabled: (enabled: boolean) => void;
  setKeyboardLayout: (layout: string) => void;
  setVisualRendererMode: (mode: VisualRendererMode) => void;
  setUserStatus: (status: UserStatusDto | null) => void;
  setPendingOutboxCount: (count: number) => void;
  refreshOutboxCount: () => Promise<void>;
  hydrateFromBackend: (
    onThemeLoaded?: (theme: "dark" | "light") => void,
    options?: { skipDashboardFetch?: boolean }
  ) => Promise<void>;
  persistSettings: (partial?: {
    theme?: "dark" | "light";
    soundEnabled?: boolean;
    showKeyboard?: boolean;
    showLiveWpm?: boolean;
    defaultTestDurationSeconds?: number;
    keyboardLayout?: string;
    reducedMotion?: boolean;
    visualRendererMode?: VisualRendererMode;
    dailyPracticeGoalMinutes?: number;
  }) => Promise<void>;
}

const getInitialSidebarState = (): boolean => {
  if (typeof window === "undefined") return false;
  try {
    const saved = localStorage.getItem("typing_trainer_sidebar_collapsed");
    return saved ? JSON.parse(saved) : false;
  } catch {
    return false;
  }
};

export const useShellStore = create<ShellState>((set, get) => ({
  isSidebarCollapsed: getInitialSidebarState(),
  isCommandPaletteOpen: false,
  zenMode: false,
  mechanicalSoundEnabled: false,
  keyboardLayout: "QWERTY • US",
  visualRendererMode: "auto",
  showKeyboard: true,
  showLiveWpm: true,
  defaultTestDurationSeconds: 60,
  reducedMotion: false,
  dailyPracticeGoalMinutes: 20,
  userStatus: null,
  pendingOutboxCount: 0,

  toggleSidebar: () =>
    set((state) => {
      const next = !state.isSidebarCollapsed;
      try {
        localStorage.setItem("typing_trainer_sidebar_collapsed", JSON.stringify(next));
      } catch {
        // ignore localStorage errors
      }
      return { isSidebarCollapsed: next };
    }),

  setSidebarCollapsed: (collapsed: boolean) => {
    try {
      localStorage.setItem("typing_trainer_sidebar_collapsed", JSON.stringify(collapsed));
    } catch {
      // ignore localStorage errors
    }
    set({ isSidebarCollapsed: collapsed });
  },

  toggleCommandPalette: () =>
    set((state) => ({ isCommandPaletteOpen: !state.isCommandPaletteOpen })),

  setCommandPaletteOpen: (open: boolean) => set({ isCommandPaletteOpen: open }),

  toggleZenMode: () => set((state) => ({ zenMode: !state.zenMode })),

  setZenMode: (enabled: boolean) => set({ zenMode: enabled }),

  toggleMechanicalSound: () =>
    set((state) => ({ mechanicalSoundEnabled: !state.mechanicalSoundEnabled })),

  setMechanicalSoundEnabled: (enabled: boolean) => set({ mechanicalSoundEnabled: enabled }),

  setKeyboardLayout: (layout: string) => set({ keyboardLayout: layout }),

  setVisualRendererMode: (mode: VisualRendererMode) => set({ visualRendererMode: mode }),

  setUserStatus: (status: UserStatusDto | null) => set({ userStatus: status }),

  setPendingOutboxCount: (count: number) => set({ pendingOutboxCount: count }),

  refreshOutboxCount: async () => {
    try {
      const listed = await listOutboxEntries();
      set({ pendingOutboxCount: listed.entries.length });
    } catch {
      // ignore when outbox probe is unavailable
    }
  },

  hydrateFromBackend: async (onThemeLoaded, options) => {
    if (!apiClient.isConnected()) {
      return;
    }
    try {
      const settingsPromise = settingsService.getSettings().catch(() => null);
      const summaryPromise = options?.skipDashboardFetch
        ? Promise.resolve(null)
        : dashboardService.getDashboardSummary().catch(() => null);
      const [settings, summary] = await Promise.all([settingsPromise, summaryPromise]);

      if (settings) {
        set({
          mechanicalSoundEnabled: Boolean(settings.soundEnabled),
          showKeyboard: Boolean(settings.showKeyboard),
          showLiveWpm: Boolean(settings.showLiveWpm),
          defaultTestDurationSeconds: settings.defaultTestDurationSeconds || 60,
          keyboardLayout: BACKEND_TO_LAYOUT[settings.keyboardLayout] || "QWERTY • US",
          reducedMotion: Boolean(settings.reducedMotion),
          visualRendererMode: BACKEND_TO_RENDERER[settings.visualRendererMode] || "auto",
          dailyPracticeGoalMinutes: settings.dailyPracticeGoalMinutes ?? 20,
        });
        if (onThemeLoaded && (settings.theme === "DARK" || settings.theme === "LIGHT")) {
          onThemeLoaded(settings.theme === "LIGHT" ? "light" : "dark");
        }
      }

      if (summary?.userStatus) {
        set({
          userStatus: summary.userStatus,
          dailyPracticeGoalMinutes: summary.dailyGoal?.targetMinutes ?? get().dailyPracticeGoalMinutes,
        });
      }
    } catch {
      // Hydrate silently falls back to local defaults if backend is unavailable
    }
  },

  persistSettings: async (partial) => {
    const prev = get();
    const nextSound = partial?.soundEnabled ?? prev.mechanicalSoundEnabled;
    const nextLayout = partial?.keyboardLayout ?? prev.keyboardLayout;
    const nextRenderer = partial?.visualRendererMode ?? prev.visualRendererMode;
    const nextShowKeyboard = partial?.showKeyboard ?? prev.showKeyboard;
    const nextShowLiveWpm = partial?.showLiveWpm ?? prev.showLiveWpm;
    const nextDuration = partial?.defaultTestDurationSeconds ?? prev.defaultTestDurationSeconds;
    const nextReducedMotion = partial?.reducedMotion ?? prev.reducedMotion;
    const nextDailyGoal = partial?.dailyPracticeGoalMinutes ?? prev.dailyPracticeGoalMinutes;

    set({
      mechanicalSoundEnabled: nextSound,
      keyboardLayout: nextLayout,
      visualRendererMode: nextRenderer,
      showKeyboard: nextShowKeyboard,
      showLiveWpm: nextShowLiveWpm,
      defaultTestDurationSeconds: nextDuration,
      reducedMotion: nextReducedMotion,
      dailyPracticeGoalMinutes: nextDailyGoal,
    });

    if (!apiClient.isConnected()) {
      return;
    }

    const storedTheme =
      partial?.theme ??
      (typeof document !== "undefined" && document.documentElement.classList.contains("dark")
        ? "dark"
        : "light");

    const dto: AppSettingsDto = {
      theme: storedTheme === "light" ? "LIGHT" : "DARK",
      soundEnabled: nextSound,
      showKeyboard: nextShowKeyboard,
      showLiveWpm: nextShowLiveWpm,
      defaultTestDurationSeconds: nextDuration,
      keyboardLayout: LAYOUT_TO_BACKEND[nextLayout] ?? "US_QWERTY",
      reducedMotion: nextReducedMotion,
      visualRendererMode: RENDERER_TO_BACKEND[nextRenderer] ?? "AUTO",
      dailyPracticeGoalMinutes: nextDailyGoal,
    };

    try {
      await settingsService.updateSettings(dto);
    } catch {
      // Surface/handle explicitly inside Settings screen when called directly; shell store keeps responsive local UI
    }
  },
}));
