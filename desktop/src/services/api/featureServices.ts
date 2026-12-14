import { apiClient } from "./apiClient";
import type { UserStatusDto, WeakKeyDto, WeakKeyOverviewDto } from "./dashboardTypes";
import type { KeyTelemetryDto, PagedResponse } from "./types";

function getClientTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

// ==========================================
// Settings & Profile Contracts (GAP-11)
// ==========================================

export interface AppSettingsDto {
  theme: "SYSTEM" | "DARK" | "LIGHT";
  soundEnabled: boolean;
  showKeyboard: boolean;
  showLiveWpm: boolean;
  defaultTestDurationSeconds: number;
  keyboardLayout: "US_QWERTY" | "UK_QWERTY" | "DVORAK" | "COLEMAK";
  reducedMotion: boolean;
  visualRendererMode: "AUTO" | "THREE_D" | "TWO_D";
  dailyPracticeGoalMinutes?: number | null;
}

export interface DatabaseBackupResponse {
  fileName: string;
  sizeBytes: number;
  createdAt: string;
}

export interface ProfileDto {
  id: string;
  displayName: string;
  createdAt: string;
  updatedAt: string;
}

export const settingsService = {
  getSettings: () => apiClient.get<AppSettingsDto>("/api/v1/settings", { requiresAuth: true }),
  updateSettings: (request: AppSettingsDto) =>
    apiClient.put<AppSettingsDto>("/api/v1/settings", request, { requiresAuth: true }),
  createBackup: () =>
    apiClient.post<DatabaseBackupResponse>("/api/v1/settings/backup", {}, { requiresAuth: true }),
  listBackups: () =>
    apiClient.get<DatabaseBackupResponse[]>("/api/v1/settings/backups", { requiresAuth: true }),
};

export const profileService = {
  getProfile: () => apiClient.get<ProfileDto>("/api/v1/profile", { requiresAuth: true }),
  updateProfile: (displayName: string) =>
    apiClient.put<ProfileDto>("/api/v1/profile", { displayName }, { requiresAuth: true }),
};

// ==========================================
// Learning Mode Contracts (Steps 2-4 & Module 4)
// ==========================================

export interface KeyChordSpecDto {
  key: string;
  requiredModifiers: string[];
  expectedHand: "left" | "right";
  expectedFinger: string;
}

export interface StageDefinitionDto {
  stageNumber: number;
  title: string;
  focusPrompt: string;
  practiceText: string;
  targetChords?: KeyChordSpecDto[] | null;
}

export interface ModuleProgressDto {
  moduleId: string;
  moduleNumber: number;
  title: string;
  description: string;
  targetWpm: number;
  masteryAccuracy: number;
  capstoneLessonId: string;
  prerequisiteModuleId: string | null;
  isUnlocked: boolean;
  capstonePassed: boolean;
  completedLessons: number;
  totalLessons: number;
  starsEarned: number;
  maxStars: number;
}

export interface LessonProgressSummaryDto {
  lessonId: string;
  lessonNumber: number;
  moduleId: string;
  moduleNumber: number;
  orderInModule: number;
  title: string;
  learningObjective: string;
  targetKeys: string[];
  isCapstone: boolean;
  prerequisiteLessonId: string | null;
  targetWpm: number;
  passAccuracy: number;
  masteryAccuracy: number;
  threeStarAccuracy: number;
  isUnlocked: boolean;
  isCompleted: boolean;
  bestStars: number;
  bestWpm: number;
  bestAccuracy: number;
  totalAttempts: number;
  attemptsToday: number;
  remainingFullXpAttemptsToday: number;
  firstCompletedAt: string | null;
  lastPracticedAt: string | null;
}

export interface LearningProgressResponse {
  catalogVersion: string;
  totalLessons: number;
  completedLessons: number;
  totalStarsEarned: number;
  maxPossibleStars: number;
  overallCompletionPercentage: number;
  modules: ModuleProgressDto[];
  lessons: LessonProgressSummaryDto[];
}

export interface LessonDetailResponse extends LessonProgressSummaryDto {
  catalogVersion: string;
  practiceText: string;
  layoutId?: string | null;
  stages?: StageDefinitionDto[] | null;
}

export interface LessonCompletionRequest {
  sessionId: string;
  grossWpm: number;
  netWpm: number;
  accuracy: number;
  totalErrors: number;
  rawCharacters: number;
  correctCharacters: number;
  durationSeconds: number;
  passage: string;
  keyTelemetry?: KeyTelemetryDto[];
  telemetryOverflow?: boolean;
}

export interface XpBreakdownDto {
  baseXp: number;
  accuracyMultiplier: number;
  adjustedBaseXp: number;
  diminishedBaseXp: number;
  qualityGateMet: boolean;
  firstTimeBonusXp: number;
  threeStarBonusXp: number;
  moduleMasteryBonusXp: number;
  dailyGoalBonusXp: number;
}

export interface LessonCompletionResponse {
  sessionId: string;
  lessonId: string;
  moduleId: string;
  starsEarned: number;
  bestStars: number;
  isCompleted: boolean;
  isPassed: boolean;
  capstonePassed: boolean;
  unlockedLessonIds: string[];
  xpAwarded: number;
  xpBreakdown: XpBreakdownDto;
  attemptNumberToday: number;
  diminishingReturnsFactor: number;
  idempotentReplay: boolean;
  updatedUserStatus: UserStatusDto;
}

export const learningService = {
  getProgress: () =>
    apiClient.get<LearningProgressResponse>("/api/v1/learning/progress", {
      requiresAuth: true,
      headers: { "X-Timezone": getClientTimezone() },
    }),
  getLessonDetail: (lessonId: string) =>
    apiClient.get<LessonDetailResponse>(
      `/api/v1/learning/lessons/${encodeURIComponent(lessonId)}`,
      {
        requiresAuth: true,
        headers: { "X-Timezone": getClientTimezone() },
      }
    ),
  completeLesson: (lessonId: string, request: LessonCompletionRequest) =>
    apiClient.post<LessonCompletionResponse>(
      `/api/v1/learning/lessons/${encodeURIComponent(lessonId)}/complete`,
      request,
      {
        requiresAuth: true,
        headers: { "X-Timezone": getClientTimezone() },
      }
    ),
};

// ==========================================
// Analytics, Recommendations & Achievements
// ==========================================

export type AnalyticsPeriod = "TODAY" | "LAST_7_DAYS" | "LAST_30_DAYS" | "ALL_TIME";

export interface AnalyticsOverviewResponse {
  period: AnalyticsPeriod;
  totalSessions: number;
  totalPracticeMinutes: number;
  averageWpm: number;
  bestWpm: number;
  averageAccuracy: number;
  currentStreakDays: number;
}

export interface TrendPointDto {
  date: string;
  sessionCount: number;
  averageWpm: number;
  averageAccuracy: number;
}

export interface TrendsResponse {
  groupBy: "DAY" | "WEEK";
  items: TrendPointDto[];
}

export interface WeakKeyStatDto {
  key: string;
  attempts: number;
  errors: number;
  errorRate: number;
  averageLatencyMs: number;
}

export interface WeakKeysResponse {
  minimumAttempts: number;
  items: WeakKeyStatDto[];
}

export interface RecommendationsResponse {
  overview: WeakKeyOverviewDto;
  items: WeakKeyDto[];
}

export const analyticsService = {
  getOverview: (period: AnalyticsPeriod = "ALL_TIME") =>
    apiClient.get<AnalyticsOverviewResponse>(
      `/api/v1/analytics/overview?period=${encodeURIComponent(period)}`,
      { requiresAuth: true, headers: { "X-Timezone": getClientTimezone() } }
    ),
  getTrends: (groupBy: "DAY" | "WEEK" = "DAY") =>
    apiClient.get<TrendsResponse>(
      `/api/v1/analytics/trends?groupBy=${encodeURIComponent(groupBy)}`,
      { requiresAuth: true, headers: { "X-Timezone": getClientTimezone() } }
    ),
  getWeakKeys: (minimumAttempts: number = 20) =>
    apiClient.get<WeakKeysResponse>(
      `/api/v1/analytics/weak-keys?minimumAttempts=${minimumAttempts}`,
      { requiresAuth: true, headers: { "X-Timezone": getClientTimezone() } }
    ),
  getRecommendations: () =>
    apiClient.get<RecommendationsResponse>("/api/v1/recommendations", { requiresAuth: true }),
};

export interface AchievementDto {
  id: string;
  title: string;
  description: string;
  category: string;
  unlocked: boolean;
  unlockedAt: string | null;
}

export interface AchievementsResponse {
  unlockedCount: number;
  totalCount: number;
  items: AchievementDto[];
}

export const achievementsService = {
  listAchievements: () =>
    apiClient.get<AchievementsResponse>("/api/v1/achievements", { requiresAuth: true }),
};

// ==========================================
// Skill Drills / Exercises, Developer & Games
// ==========================================

export interface ExerciseDto {
  id: string;
  title: string;
  category: string;
  level: string;
  content: string;
  language: string;
  tags: string[];
  bundled: boolean;
  createdAt: string | null;
}

export interface CreateExerciseRequest {
  title: string;
  category: string;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  content: string;
  language?: string;
  tags?: string[];
}

export const exerciseService = {
  listExercises: (params?: { category?: string; level?: string; page?: number; size?: number }) => {
    const query = new URLSearchParams();
    if (params?.category) query.set("category", params.category);
    if (params?.level) query.set("level", params.level);
    query.set("page", String(params?.page ?? 0));
    query.set("size", String(params?.size ?? 30));
    return apiClient.get<PagedResponse<ExerciseDto>>(`/api/v1/exercises?${query.toString()}`, {
      requiresAuth: true,
    });
  },
  createExercise: (req: CreateExerciseRequest) =>
    apiClient.post<ExerciseDto>("/api/v1/exercises", req, { requiresAuth: true }),
  deleteExercise: (id: string) =>
    apiClient.delete<void>(`/api/v1/exercises/${encodeURIComponent(id)}`, { requiresAuth: true }),
};

export interface DeveloperSnippetDto {
  id: string;
  title: string;
  language: string;
  content: string;
  bundled: boolean;
  createdAt: string | null;
}

export interface CreateDeveloperSnippetRequest {
  title: string;
  language: string;
  content: string;
}

export const developerService = {
  listSnippets: (language?: string) =>
    apiClient.get<DeveloperSnippetDto[]>(
      language
        ? `/api/v1/developer/snippets?language=${encodeURIComponent(language)}`
        : "/api/v1/developer/snippets",
      { requiresAuth: true }
    ),
  createSnippet: (req: CreateDeveloperSnippetRequest) =>
    apiClient.post<DeveloperSnippetDto>("/api/v1/developer/snippets", req, { requiresAuth: true }),
  deleteSnippet: (id: string) =>
    apiClient.delete<void>(`/api/v1/developer/snippets/${encodeURIComponent(id)}`, {
      requiresAuth: true,
    }),
};

export interface GameScoreDto {
  id: string;
  gameId: string;
  score: number;
  wpm: number;
  accuracy: number;
  achievedAt: string;
}

export interface GameScoreRequest {
  gameId: "meteor-descent" | "ghost-typist" | "word-cascade";
  score: number;
  wpm: number;
  accuracy: number;
}

export const gameService = {
  listScores: (gameId?: string) =>
    apiClient.get<{ items: GameScoreDto[] }>(
      gameId
        ? `/api/v1/games/scores?gameId=${encodeURIComponent(gameId)}`
        : "/api/v1/games/scores",
      { requiresAuth: true }
    ),
  submitScore: (req: GameScoreRequest) =>
    apiClient.post<GameScoreDto>("/api/v1/games/scores", req, { requiresAuth: true }),
};
