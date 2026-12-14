import { useState, useMemo, useEffect, useRef } from "react";
import { useInRouterContext, useNavigate, useParams, useLocation } from "react-router-dom";
import { PageHeader } from "../components/layout/PageHeader";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Compass,
  Hand,
  Lock,
  Play,
  Sparkles,
  Star,
} from "lucide-react";
import {
  Stylized3DEmblem,
  resolveKeyTarget,
  type FingerZone,
} from "../components/visuals";
import { VisualStage3D, typingVisualBridge } from "../components/visuals/3d";
import { apiClient } from "../services/api/apiClient";
import { useOptionalBackendHealth } from "../hooks/backendHealthContext";
import { useLearningStore } from "../features/learning/useLearningStore";
import { LessonPracticeDrill } from "../features/learning/LessonPracticeDrill";

interface CurriculumModuleVisual {
  id: string;
  backendModuleId: string;
  moduleNumber: number;
  title: string;
  keys: string;
  previewKeys: string[];
  focalKeycap: string;
  focalZone: FingerZone;
  reachRule: string;
  description: string;
  status: string;
  locked: boolean;
}

const MODULE_VISUALS: ReadonlyArray<CurriculumModuleVisual> = [
  {
    id: "module-1",
    backendModuleId: "MODULE_1",
    moduleNumber: 1,
    title: "Home Row Mastery",
    keys: "A S D F • J K L ;",
    previewKeys: ["f", "j", "d", "k", "s", "l", "a", ";"],
    focalKeycap: "F",
    focalZone: "index",
    reachRule:
      "Rest index fingers over the tactile bumps on F and J, hovering curved fingers lightly over A-S-D and K-L-;.",
    description: "Foundational finger placement and anchor keys F and J homing bumps.",
    status: "Available",
    locked: false,
  },
  {
    id: "module-2",
    backendModuleId: "MODULE_2",
    moduleNumber: 2,
    title: "Top Row Extensions",
    keys: "Q W E R T • Y U I O P",
    previewKeys: ["e", "i", "r", "u", "t", "y", "q", "p"],
    focalKeycap: "E",
    focalZone: "middle",
    reachRule:
      "Extend individual fingers smoothly up to the top row while anchoring adjacent fingers cleanly on home row.",
    description: "Vertical finger reaches from home row to top row vowel clusters.",
    status: "Preview Available",
    locked: true,
  },
  {
    id: "module-3",
    backendModuleId: "MODULE_3",
    moduleNumber: 3,
    title: "Bottom Row & Lateral Reaches",
    keys: "Z X C V B • N M , . /",
    previewKeys: ["c", ",", "v", "m", "x", ".", "z", "/"],
    focalKeycap: "C",
    focalZone: "middle",
    reachRule:
      "Curled fingers tuck cleanly downward to lower keys without pulling your palms downward onto the desk.",
    description: "Downwards diagonal key navigation and pinky lateral extensions.",
    status: "Preview Available",
    locked: true,
  },
  {
    id: "module-4",
    backendModuleId: "MODULE_4",
    moduleNumber: 4,
    title: "Number Row & Symbols",
    keys: "1 2 3 4 5 • 6 7 8 9 0 • Shift",
    previewKeys: ["A", "J", "1", "0", "(", ")", "?"],
    focalKeycap: "?",
    focalZone: "pinky",
    reachRule:
      "Hold Shift with the opposite hand pinky while tapping uppercase letters or top-row/symbol targets.",
    description: "Upper tier numeral reaches, opposite-hand Shift chords, and punctuation symbols.",
    status: "Preview Available",
    locked: true,
  },
];

interface RouterBridgeProps {
  lessonIdParam?: string;
  pathname: string;
  navigateTo: (path: string) => void;
}

export function LearningMode() {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return <RoutedLearningMode />;
  }
  return <LearningModeContent pathname="/learning-mode" navigateTo={() => {}} />;
}

function RoutedLearningMode() {
  const navigate = useNavigate();
  const params = useParams<{ lessonId?: string }>();
  const location = useLocation();
  return (
    <LearningModeContent
      lessonIdParam={params.lessonId}
      pathname={location.pathname}
      navigateTo={(path) => navigate(path)}
    />
  );
}

function LearningModeContent({ lessonIdParam, pathname, navigateTo }: RouterBridgeProps) {
  const backendHealth = useOptionalBackendHealth();
  const {
    progress,
    progressLoading,
    progressError,
    activeLesson,
    activeStageIndex,
    screenView,
    loadProgress,
    openLessonBriefing,
    startLessonDrill,
    setActiveStageIndex,
    setScreenView,
    resetActiveLesson,
  } = useLearningStore();

  const [selectedModuleId, setSelectedModuleId] = useState<string>("module-1");
  const [selectedKey, setSelectedKey] = useState<string | null>("f");
  const [preferredThumb, setPreferredThumb] = useState<"lt" | "rt" | undefined>(undefined);
  const strikeReleaseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeModule = useMemo(
    () => MODULE_VISUALS.find((m) => m.id === selectedModuleId) ?? MODULE_VISUALS[0]!,
    [selectedModuleId]
  );

  // Hydrate persistent 32-lesson roadmap when backend API is initialized
  useEffect(() => {
    if (apiClient.isConnected() || backendHealth?.state === "Online") {
      if (apiClient.isConnected()) {
        void loadProgress();
      }
    }
  }, [backendHealth?.state, loadProgress]);

  const syncedRouteKeyRef = useRef<string | null>(null);

  // Synchronize direct deep links (/learning-mode/lesson/:lessonId/briefing|practice) once per route navigation
  useEffect(() => {
    if (!lessonIdParam) {
      syncedRouteKeyRef.current = null;
      return;
    }
    if (!apiClient.isConnected()) {
      return;
    }
    const routeKey = `${lessonIdParam}:${pathname}`;
    if (syncedRouteKeyRef.current === routeKey) {
      return;
    }
    syncedRouteKeyRef.current = routeKey;

    if (!activeLesson || activeLesson.lessonId !== lessonIdParam) {
      void openLessonBriefing(lessonIdParam).then(() => {
        if (pathname.endsWith("/practice")) {
          startLessonDrill(0);
        }
      });
    } else if (pathname.endsWith("/practice") && screenView !== "drill" && screenView !== "results") {
      startLessonDrill(activeStageIndex);
    } else if (pathname.endsWith("/briefing") && screenView !== "briefing") {
      setScreenView("briefing");
    }
  }, [lessonIdParam, pathname, activeLesson, activeStageIndex, screenView, openLessonBriefing, startLessonDrill, setScreenView]);

  const triggerDemonstratedStrike = (charOrThumb: string | null, thumbOverride?: "lt" | "rt") => {
    if (!charOrThumb) return;
    const resolved = resolveKeyTarget(charOrThumb, { preferredThumb: thumbOverride });
    if (!resolved) return;

    if (strikeReleaseTimerRef.current) {
      clearTimeout(strikeReleaseTimerRef.current);
    }

    const now = performance.now();
    if (resolved.modifierKeyId) {
      typingVisualBridge.emit({
        code: resolved.modifierKeyId,
        phase: "down",
        outcome: "modifier",
        timestampMs: now,
      });
    }
    typingVisualBridge.emit({
      code: resolved.primaryKeyId,
      phase: "down",
      outcome: "correct",
      timestampMs: now,
    });

    strikeReleaseTimerRef.current = setTimeout(() => {
      const releaseNow = performance.now();
      typingVisualBridge.emit({
        code: resolved.primaryKeyId,
        phase: "up",
        outcome: "neutral",
        timestampMs: releaseNow,
      });
      if (resolved.modifierKeyId) {
        typingVisualBridge.emit({
          code: resolved.modifierKeyId,
          phase: "up",
          outcome: "neutral",
          timestampMs: releaseNow,
        });
      }
    }, 480);
  };

  useEffect(() => {
    return () => {
      if (strikeReleaseTimerRef.current) {
        clearTimeout(strikeReleaseTimerRef.current);
      }
    };
  }, []);

  const handleSelectModule = (moduleItem: CurriculumModuleVisual) => {
    setSelectedModuleId(moduleItem.id);
    setPreferredThumb(undefined);
    const nextKey = moduleItem.previewKeys[0] ?? null;
    setSelectedKey(nextKey);
    triggerDemonstratedStrike(nextKey);
  };

  const handleSelectKeyPreview = (keyItem: string | null, thumb?: "lt" | "rt") => {
    setSelectedKey(keyItem);
    setPreferredThumb(thumb);
    triggerDemonstratedStrike(keyItem, thumb);
  };

  const handleOpenLesson = (lessonId: string) => {
    void openLessonBriefing(lessonId);
    navigateTo(`/learning-mode/lesson/${encodeURIComponent(lessonId)}/briefing`);
  };

  const handleExitToRoadmap = () => {
    resetActiveLesson();
    navigateTo("/learning-mode");
  };

  const handleBeginDrill = () => {
    if (!activeLesson) return;
    startLessonDrill(activeStageIndex);
    navigateTo(`/learning-mode/lesson/${encodeURIComponent(activeLesson.lessonId)}/practice`);
  };

  // Next unlocked lesson helper for SCR-304
  const nextLessonId = useMemo(() => {
    if (!progress || !activeLesson) return null;
    const next = progress.lessons.find((l) => l.lessonNumber === activeLesson.lessonNumber + 1);
    return next?.lessonId ?? null;
  }, [progress, activeLesson]);

  // SCR-303 & SCR-304 Interactive Drill & Results
  if (activeLesson && (screenView === "drill" || screenView === "results")) {
    return (
      <LessonPracticeDrill
        lesson={activeLesson}
        nextLessonId={nextLessonId}
        onOpenNextLesson={handleOpenLesson}
        onExitToBriefing={() => {
          setScreenView("briefing");
          navigateTo(`/learning-mode/lesson/${encodeURIComponent(activeLesson.lessonId)}/briefing`);
        }}
        onExitToRoadmap={handleExitToRoadmap}
      />
    );
  }

  // SCR-302 Interactive Lesson Briefing (+ M4-PO-02 Option C Stage 1..5 Navigator)
  if (activeLesson && screenView === "briefing") {
    const stages =
      activeLesson.stages && activeLesson.stages.length > 0 ? activeLesson.stages : null;
    const activeStage = stages ? (stages[activeStageIndex] ?? stages[0]!) : null;
    const focusChar =
      activeStage?.targetChords?.[0]?.key ??
      activeStage?.practiceText?.[0] ??
      activeLesson.targetKeys[0] ??
      "f";

    return (
      <div className="space-y-5 max-w-5xl mx-auto" data-testid="scr-302-lesson-briefing">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={handleExitToRoadmap}>
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Curriculum Roadmap
          </Button>
          <span className="text-xs font-mono text-muted-foreground">
            SCR-302 • Lesson {activeLesson.lessonNumber} Briefing ({activeLesson.layoutId || "CUR-03-BUNDLE-1"})
          </span>
        </div>

        <Card className="border border-border shadow-sm">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                    Module {activeLesson.moduleNumber} • Lesson {activeLesson.lessonNumber}
                  </span>
                  {activeLesson.isCapstone && (
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 font-semibold">
                      Capstone Exam (Requires &ge; 2★ &amp; &ge; 95% Accuracy)
                    </span>
                  )}
                </div>
                <CardTitle className="text-xl mt-1.5">{activeLesson.title}</CardTitle>
                <CardDescription className="text-xs mt-1">
                  {activeLesson.learningObjective}
                </CardDescription>
              </div>

              <Button
                size="sm"
                disabled={!activeLesson.isUnlocked}
                onClick={handleBeginDrill}
                data-testid="btn-start-lesson-drill"
              >
                <Play className="w-4 h-4 mr-1.5 fill-current" />
                {activeLesson.isUnlocked ? "Begin Guided Drill" : "Locked Lesson"}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Threshold & Daily Attempts Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-secondary/40 border border-border">
                <span className="text-[10px] text-muted-foreground block">Target Velocity</span>
                <span className="font-mono font-bold">{activeLesson.targetWpm} WPM</span>
              </div>
              <div className="p-2.5 rounded-lg bg-secondary/40 border border-border">
                <span className="text-[10px] text-muted-foreground block">Pass / Mastery</span>
                <span className="font-mono font-bold">
                  {activeLesson.passAccuracy}% / {activeLesson.masteryAccuracy}%
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-secondary/40 border border-border">
                <span className="text-[10px] text-muted-foreground block">Personal Best</span>
                <span className="font-mono font-bold">
                  {activeLesson.bestStars}★ ({activeLesson.bestWpm.toFixed(1)} WPM)
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-secondary/40 border border-border">
                <span className="text-[10px] text-muted-foreground block">Full-XP Attempts Today</span>
                <span className="font-mono font-bold">
                  {activeLesson.remainingFullXpAttemptsToday} / 3 remaining
                </span>
              </div>
            </div>

            {/* Module 4 M4-PO-02 Option C Stage Selector */}
            {stages && (
              <div className="space-y-2.5" data-testid="module4-stage-selector">
                <div className="flex flex-wrap items-center gap-1.5">
                  {stages.map((st, idx) => (
                    <button
                      key={st.stageNumber}
                      type="button"
                      onClick={() => setActiveStageIndex(idx)}
                      data-testid={`lesson-stage-tab-${st.stageNumber}`}
                      className={`px-3 py-1 rounded-md text-xs font-mono font-semibold border transition-colors ${
                        activeStageIndex === idx
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-secondary/50 text-foreground border-border hover:border-primary/40"
                      }`}
                    >
                      Stage {st.stageNumber}: {st.title}
                    </button>
                  ))}
                </div>
                {activeStage && (
                  <div className="p-3 rounded-lg bg-secondary/30 border border-border space-y-1.5">
                    <div className="text-xs font-medium text-foreground">{activeStage.focusPrompt}</div>
                    <div className="text-xs font-mono text-muted-foreground bg-background/70 p-2 rounded border border-border">
                      {activeStage.practiceText}
                    </div>
                  </div>
                )}
              </div>
            )}

            <VisualStage3D
              activeChar={focusChar}
              highlightedKeys={activeLesson.targetKeys}
              defaultHandMode="solid"
              defaultCameraPreset="learning-overhead"
              showCameraControls
              showPostureInsetFallback
              compactHeader
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Mode"
        subtitle="Progressive touch typing curriculum designed for anatomical precision and ergonomic reach consistency."
        actions={
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center">
              <Stylized3DEmblem
                variant="keyboard-hero"
                size={42}
                label="Stylized 3D Pastel Mechanical Keyboard Hero"
              />
            </div>
            <Button
              size="sm"
              className="space-x-1.5"
              onClick={() => handleSelectModule(MODULE_VISUALS[0]!)}
            >
              <BookOpen className="w-4 h-4" />
              <span>Focus Home Row Briefing</span>
            </Button>
          </div>
        }
      />

      {/* SCR-302 Ergonomic Briefing & Synchronized 3D Keyboard + Hand Stage */}
      <Card
        className="border border-border bg-card shadow-sm overflow-hidden"
        data-testid="learning-visual-stage"
      >
        <CardHeader className="pb-3 border-b border-border/60 bg-secondary/20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Stylized3DEmblem
                variant="learning-compass"
                size={40}
                label="Ergonomic Briefing Compass"
              />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                    Module {activeModule.moduleNumber} Briefing Visuals
                  </span>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    {activeModule.keys}
                  </span>
                </div>
                <CardTitle className="text-base mt-1">{activeModule.title}</CardTitle>
              </div>
            </div>

            {/* Interactive Key Selector Pills + CUR-02 L/R Thumb Demo */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Target Key Visual Selector">
              <button
                type="button"
                onClick={() => handleSelectKeyPreview(null)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                  selectedKey === null
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-secondary/70 text-muted-foreground border-border hover:text-foreground"
                }`}
                data-testid="preview-all-module-keys"
              >
                All Module Keys
              </button>
              {activeModule.previewKeys.map((keyItem) => {
                const isSelected = selectedKey === keyItem && !preferredThumb;
                return (
                  <button
                    key={keyItem}
                    type="button"
                    onClick={() => handleSelectKeyPreview(keyItem)}
                    className={`min-w-[30px] px-2 py-1 rounded-md text-xs font-mono font-bold border transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-blue-600 text-white border-blue-500 shadow-xs"
                        : "bg-secondary/70 text-foreground border-border hover:border-primary/50"
                    }`}
                    data-testid={`preview-key-${keyItem}`}
                    aria-pressed={isSelected}
                  >
                    {keyItem.toUpperCase()}
                  </button>
                );
              })}

              {/* Separate Left & Right Thumb Spacebar Demonstration (CUR-02 Alt A) */}
              <button
                type="button"
                onClick={() => handleSelectKeyPreview("lt", "lt")}
                className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold border transition-colors cursor-pointer ${
                  selectedKey === "lt"
                    ? "bg-slate-700 text-white border-slate-400 shadow-xs"
                    : "bg-secondary/70 text-foreground border-border hover:border-primary/50"
                }`}
                data-testid="preview-key-lt"
                aria-pressed={selectedKey === "lt"}
              >
                L-Thumb
              </button>
              <button
                type="button"
                onClick={() => handleSelectKeyPreview("rt", "rt")}
                className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold border transition-colors cursor-pointer ${
                  selectedKey === "rt"
                    ? "bg-slate-700 text-white border-slate-400 shadow-xs"
                    : "bg-secondary/70 text-foreground border-border hover:border-primary/50"
                }`}
                data-testid="preview-key-rt"
                aria-pressed={selectedKey === "rt"}
              >
                R-Thumb
              </button>
              <button
                type="button"
                onClick={() => triggerDemonstratedStrike(selectedKey, preferredThumb)}
                disabled={selectedKey === null}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 disabled:opacity-45 cursor-pointer"
                data-testid="demonstrate-key-strike-button"
              >
                <Play className="w-3 h-3" />
                <span>Animate Strike</span>
              </button>
            </div>
          </div>

          <CardDescription className="text-xs pt-2 flex items-start gap-2 leading-relaxed">
            <Hand className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <span>{activeModule.reachRule}</span>
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-4 space-y-4">
          <VisualStage3D
            activeChar={selectedKey ?? undefined}
            preferredThumb={preferredThumb}
            highlightedKeys={selectedKey === null ? activeModule.previewKeys : undefined}
            defaultHandMode="solid"
            defaultCameraPreset="learning-overhead"
            showCameraControls
            showPostureInsetFallback
            compactHeader
          />
        </CardContent>
      </Card>

      {/* Curriculum Module Cards Grid with Live Backend Progression (SCR-301) */}
      {progressLoading && (
        <div className="text-xs font-mono text-muted-foreground">Loading persisted curriculum progress...</div>
      )}
      {progressError && (
        <div className="text-xs text-rose-500">{progressError}</div>
      )}

      {progress && (
        <Card className="border border-border bg-secondary/20" data-testid="scr-301-live-roadmap-summary">
          <CardContent className="py-3 px-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <span className="font-semibold text-foreground">Curriculum Mastery:</span>{" "}
              <span className="font-mono">
                {progress.completedLessons} / {progress.totalLessons} lessons completed ({progress.overallCompletionPercentage}%)
              </span>
            </div>
            <div className="font-mono text-amber-500 font-semibold">
              {progress.totalStarsEarned} / {progress.maxPossibleStars} ★ Earned
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {MODULE_VISUALS.map((m) => {
          const isSelectedModule = m.id === activeModule.id;
          const liveMod = progress?.modules.find((pm) => pm.moduleId === m.backendModuleId);
          const liveLessons = progress?.lessons.filter((pl) => pl.moduleId === m.backendModuleId) ?? [];
          const isUnlocked = liveMod ? liveMod.isUnlocked : !m.locked;

          return (
            <Card
              key={m.id}
              className={`border transition-all ${
                isSelectedModule
                  ? "border-primary ring-1 ring-primary/30 shadow-sm"
                  : !isUnlocked
                    ? "bg-card/60 border-border/70"
                    : "border-border hover:border-primary/50 shadow-xs"
              }`}
              data-testid={`learning-module-card-${m.id}`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Stylized3DEmblem
                      variant="keycap-3d"
                      size={46}
                      keycapLegend={m.focalKeycap}
                      fingerZone={m.focalZone}
                      label={`${m.title} 3D keycap badge ${m.focalKeycap}`}
                    />
                    <div className="space-y-1">
                      <span className="inline-block text-[11px] font-mono font-medium text-primary bg-primary/10 px-2 py-0.5 rounded">
                        {m.keys}
                      </span>
                      <CardTitle className="text-base">{liveMod?.title ?? m.title}</CardTitle>
                    </div>
                  </div>

                  {!isUnlocked ? (
                    <span className="flex items-center space-x-1 text-[11px] text-muted-foreground font-medium shrink-0">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Locked</span>
                    </span>
                  ) : (
                    <span className="flex items-center space-x-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {liveMod
                          ? `${liveMod.completedLessons}/${liveMod.totalLessons} • ${liveMod.starsEarned}★`
                          : m.status}
                      </span>
                    </span>
                  )}
                </div>

                <CardDescription className="text-xs leading-relaxed pt-1">
                  {liveMod?.description ?? m.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3">
                <Button
                  variant={isSelectedModule ? "default" : "outline"}
                  size="sm"
                  className="w-full justify-between"
                  onClick={() => handleSelectModule(m)}
                  data-testid={`preview-module-button-${m.id}`}
                >
                  <span>
                    {isSelectedModule ? "Inspecting Visual Briefing" : "Preview Hand & Key Visuals"}
                  </span>
                  {isSelectedModule ? (
                    <Sparkles className="w-3.5 h-3.5 ml-1" />
                  ) : (
                    <Compass className="w-3.5 h-3.5 ml-1" />
                  )}
                </Button>

                {liveLessons.length > 0 && (
                  <div className="space-y-1.5 pt-1 border-t border-border/60">
                    {liveLessons.map((lessonItem) => (
                      <div
                        key={lessonItem.lessonId}
                        className="flex items-center justify-between gap-2 text-xs p-2 rounded-md bg-secondary/30 border border-border/50"
                        data-testid={`roadmap-lesson-${lessonItem.lessonId}`}
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-foreground truncate">
                            {lessonItem.lessonNumber}. {lessonItem.title}
                            {lessonItem.isCapstone && (
                              <span className="ml-1.5 text-[10px] font-mono text-amber-500">
                                [Capstone]
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-muted-foreground flex items-center gap-2">
                            <span>Target {lessonItem.targetWpm} WPM</span>
                            <span className="inline-flex items-center gap-0.5">
                              <Star className="w-2.5 h-2.5 text-amber-400" />
                              {lessonItem.bestStars}/3
                            </span>
                            {lessonItem.isCompleted && (
                              <span>Best {lessonItem.bestWpm.toFixed(0)} WPM</span>
                            )}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant={lessonItem.isUnlocked ? "secondary" : "ghost"}
                          disabled={!lessonItem.isUnlocked}
                          onClick={() => handleOpenLesson(lessonItem.lessonId)}
                          data-testid={`open-lesson-${lessonItem.lessonId}`}
                        >
                          {lessonItem.isUnlocked ? (
                            <>
                              <Play className="w-3 h-3 mr-1" />
                              {lessonItem.isCompleted ? "Replay" : "Start"}
                            </>
                          ) : (
                            <Lock className="w-3 h-3" />
                          )}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export default LearningMode;
