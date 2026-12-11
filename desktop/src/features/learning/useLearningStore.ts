import { create } from "zustand";
import { apiClient } from "../../services/api/apiClient";
import {
  learningService,
  type LearningProgressResponse,
  type LessonCompletionRequest,
  type LessonCompletionResponse,
  type LessonDetailResponse,
} from "../../services/api/featureServices";
import { enqueueLessonCompletionOutbox } from "../../services/api/outboxService";
import { useShellStore } from "../../store/useShellStore";

export type LearningScreenView = "roadmap" | "briefing" | "drill" | "results";

interface LearningState {
  progress: LearningProgressResponse | null;
  progressLoading: boolean;
  progressError: string | null;

  activeLesson: LessonDetailResponse | null;
  lessonLoading: boolean;
  lessonError: string | null;

  activeStageIndex: number;
  screenView: LearningScreenView;

  lastCompletion: LessonCompletionResponse | null;
  queuedOffline: boolean;
  submissionError: string | null;
  isSubmitting: boolean;

  loadProgress: () => Promise<void>;
  openLessonBriefing: (lessonId: string) => Promise<void>;
  startLessonDrill: (stageIndex?: number) => void;
  setActiveStageIndex: (stageIndex: number) => void;
  setScreenView: (view: LearningScreenView) => void;
  submitLessonAttempt: (lessonId: string, request: LessonCompletionRequest) => Promise<void>;
  resetActiveLesson: () => void;
}

function getTimezoneSafe(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export const useLearningStore = create<LearningState>((set) => ({
  progress: null,
  progressLoading: false,
  progressError: null,

  activeLesson: null,
  lessonLoading: false,
  lessonError: null,

  activeStageIndex: 0,
  screenView: "roadmap",

  lastCompletion: null,
  queuedOffline: false,
  submissionError: null,
  isSubmitting: false,

  loadProgress: async () => {
    if (!apiClient.isConnected()) {
      return;
    }
    set({ progressLoading: true, progressError: null });
    try {
      const progress = await learningService.getProgress();
      set({ progress, progressLoading: false, progressError: null });
    } catch (err: unknown) {
      set({
        progressLoading: false,
        progressError: err instanceof Error ? err.message : "Failed to load learning roadmap",
      });
    }
  },

  openLessonBriefing: async (lessonId: string) => {
    if (!apiClient.isConnected()) {
      set({ lessonError: "Local backend is offline" });
      return;
    }
    set({
      lessonLoading: true,
      lessonError: null,
      lastCompletion: null,
      queuedOffline: false,
      submissionError: null,
    });
    try {
      const detail = await learningService.getLessonDetail(lessonId);
      set({
        activeLesson: detail,
        activeStageIndex: 0,
        screenView: "briefing",
        lessonLoading: false,
      });
    } catch (err: unknown) {
      set({
        lessonLoading: false,
        lessonError: err instanceof Error ? err.message : "Failed to load lesson details",
      });
    }
  },

  startLessonDrill: (stageIndex = 0) =>
    set({
      activeStageIndex: stageIndex,
      screenView: "drill",
      lastCompletion: null,
      queuedOffline: false,
      submissionError: null,
    }),

  setActiveStageIndex: (stageIndex: number) => set({ activeStageIndex: stageIndex }),

  setScreenView: (view: LearningScreenView) => set({ screenView: view }),

  submitLessonAttempt: async (lessonId: string, request: LessonCompletionRequest) => {
    set({
      isSubmitting: true,
      submissionError: null,
      queuedOffline: false,
      screenView: "results",
    });

    if (!apiClient.isConnected()) {
      try {
        await enqueueLessonCompletionOutbox(
          request.sessionId,
          lessonId,
          getTimezoneSafe(),
          request as unknown as Record<string, unknown>
        );
        await useShellStore.getState().refreshOutboxCount();
        set({ isSubmitting: false, queuedOffline: true });
      } catch {
        set({
          isSubmitting: false,
          submissionError: "Local backend offline and failed to queue attempt.",
        });
      }
      return;
    }

    try {
      const res = await learningService.completeLesson(lessonId, request);
      if (res.updatedUserStatus) {
        useShellStore.getState().setUserStatus(res.updatedUserStatus);
      }
      const updatedProgress = await learningService.getProgress().catch(() => null);
      const updatedDetail = await learningService.getLessonDetail(lessonId).catch(() => null);
      set((state) => ({
        isSubmitting: false,
        lastCompletion: res,
        progress: updatedProgress ?? state.progress,
        activeLesson: updatedDetail ?? state.activeLesson,
        queuedOffline: false,
      }));
    } catch (err: unknown) {
      let queued = false;
      const maybeStatus =
        typeof err === "object" && err !== null && "status" in err
          ? (err as { status?: number }).status
          : undefined;
      if (maybeStatus === undefined || maybeStatus >= 500) {
        try {
          await enqueueLessonCompletionOutbox(
            request.sessionId,
            lessonId,
            getTimezoneSafe(),
            request as unknown as Record<string, unknown>
          );
          await useShellStore.getState().refreshOutboxCount();
          queued = true;
        } catch {
          queued = false;
        }
      }
      set({
        isSubmitting: false,
        queuedOffline: queued,
        submissionError: queued
          ? null
          : err instanceof Error
            ? err.message
            : "Failed to save lesson completion",
      });
    }
  },

  resetActiveLesson: () =>
    set({
      activeLesson: null,
      activeStageIndex: 0,
      screenView: "roadmap",
      lastCompletion: null,
      queuedOffline: false,
      submissionError: null,
    }),
}));
