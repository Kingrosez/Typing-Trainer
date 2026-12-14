import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Gauge,
  Hand,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { VisualStage3D, TrophyStage3D, typingVisualBridge, type TrophyTier } from "../../components/visuals/3d";
import { resolveKeyTarget } from "../../components/visuals";
import type { LessonDetailResponse } from "../../services/api/featureServices";
import { useTypingEngineStore } from "../typing-engine";
import { useKeystrokeCapture } from "../typing-engine/hooks/useKeystrokeCapture";
import { useMonotonicTimer } from "../typing-engine/hooks/useMonotonicTimer";
import type { KeyTelemetrySummary } from "../typing-engine/types";
import { useShellStore } from "../../store/useShellStore";
import { mechanicalAudioEngine } from "../../services/audio/mechanicalAudioEngine";
import { useLearningStore } from "./useLearningStore";

interface AccumulatedStageResult {
  totalStrokes: number;
  correctStrokes: number;
  incorrectStrokes: number;
  durationSeconds: number;
  passage: string;
  telemetryMap: Map<string, KeyTelemetrySummary>;
}

interface LessonPracticeDrillProps {
  lesson: LessonDetailResponse;
  onExitToBriefing: () => void;
  onExitToRoadmap: () => void;
  onOpenNextLesson?: (nextLessonId: string) => void;
  nextLessonId?: string | null;
}

export function LessonPracticeDrill({
  lesson,
  onExitToBriefing,
  onExitToRoadmap,
  onOpenNextLesson,
  nextLessonId,
}: LessonPracticeDrillProps) {
  const {
    screenView,
    activeStageIndex,
    setActiveStageIndex,
    lastCompletion,
    queuedOffline,
    submissionError,
    isSubmitting,
    submitLessonAttempt,
    startLessonDrill,
  } = useLearningStore();

  const mechanicalSoundEnabled = useShellStore((s) => s.mechanicalSoundEnabled);

  const stages = useMemo(
    () =>
      lesson.stages && lesson.stages.length > 0
        ? lesson.stages
        : [
            {
              stageNumber: 1,
              title: lesson.title,
              focusPrompt: lesson.learningObjective,
              practiceText: lesson.practiceText,
              targetChords: null,
            },
          ],
    [lesson]
  );

  const activeStage = stages[activeStageIndex] ?? stages[0]!;
  const isFinalStage = activeStageIndex >= stages.length - 1;

  const [isPauseModalOpen, setIsPauseModalOpen] = useState(false);
  const [stageCompletedBanner, setStageCompletedBanner] = useState(false);

  const accumulatedRef = useRef<AccumulatedStageResult>({
    totalStrokes: 0,
    correctStrokes: 0,
    incorrectStrokes: 0,
    durationSeconds: 0,
    passage: "",
    telemetryMap: new Map(),
  });
  const stageSubmittedRef = useRef(false);
  const lastOutcomeRef = useRef<"correct" | "incorrect" | "modifier" | "neutral">("neutral");

  const engineStore = useTypingEngineStore();
  const engineState = useTypingEngineStore((s) => s.engineState);
  const characters = useTypingEngineStore((s) => s.characters);
  const cursorIndex = useTypingEngineStore((s) => s.cursorIndex);
  const metrics = useTypingEngineStore((s) => s.metrics);

  const initStageEngine = useCallback(
    (passageText: string) => {
      const store = useTypingEngineStore.getState();
      if (store.engineState !== "IDLE") {
        store.resetSession();
      }
      store.initializeSession(passageText, {
        mode: "learning-mode",
        allowPause: true,
        smartAutoAdvance: false,
      });
      stageSubmittedRef.current = false;
      setStageCompletedBanner(false);
      setIsPauseModalOpen(false);
    },
    []
  );

  // Initialize typing engine when drill screen or active stage changes
  useEffect(() => {
    if (screenView === "drill") {
      initStageEngine(activeStage.practiceText);
    }
    return () => {
      const st = useTypingEngineStore.getState();
      if (st.engineState !== "IDLE") {
        st.resetSession();
      }
    };
  }, [screenView, activeStage.practiceText, initStageEngine]);

  const { activeSeconds } = useMonotonicTimer({
    engineState,
    onTick: useCallback(() => {
      engineStore.tickTimer();
    }, [engineStore]),
    tickIntervalMs: 100,
  });

  const finalizeEntireLesson = useCallback(
    (finalStagePayload: {
      totalStrokes: number;
      correctStrokes: number;
      incorrectStrokes: number;
      durationSeconds: number;
      passage: string;
      keyTelemetry: KeyTelemetrySummary[];
      telemetryOverflow: boolean;
    }) => {
      const acc = accumulatedRef.current;
      const sumRaw = acc.totalStrokes + finalStagePayload.totalStrokes;
      const sumCorrect = acc.correctStrokes + finalStagePayload.correctStrokes;
      const sumErrors = acc.incorrectStrokes + finalStagePayload.incorrectStrokes;
      const sumSeconds = Math.max(0.5, acc.durationSeconds + finalStagePayload.durationSeconds);

      const mergedTelemetry = new Map<string, KeyTelemetrySummary>(acc.telemetryMap);
      for (const t of finalStagePayload.keyTelemetry) {
        const prev = mergedTelemetry.get(t.keyChar);
        if (prev) {
          mergedTelemetry.set(t.keyChar, {
            keyChar: t.keyChar,
            opportunities: prev.opportunities + t.opportunities,
            errors: prev.errors + t.errors,
            totalLatencyMs: prev.totalLatencyMs + t.totalLatencyMs,
          });
        } else {
          mergedTelemetry.set(t.keyChar, { ...t });
        }
      }

      const telemetryList = Array.from(mergedTelemetry.values())
        .slice(0, 100)
        .map((t) => ({
          keyChar:
            t.keyChar === " "
              ? "Space"
              : t.keyChar === "\n"
                ? "Enter"
                : t.keyChar === "\t"
                  ? "Tab"
                  : t.keyChar,
          opportunities: t.opportunities,
          errors: t.errors,
          totalLatencyMs: t.totalLatencyMs,
        }));

      const minutes = sumSeconds / 60;
      const grossWpm = minutes > 0 ? Math.round((sumRaw / 5 / minutes) * 10) / 10 : 0;
      const netWpm =
        minutes > 0 ? Math.max(0, Math.round(((sumCorrect / 5) / minutes) * 10) / 10) : 0;
      const accuracy =
        sumRaw > 0 ? Math.round(((sumCorrect / sumRaw) * 100) * 10) / 10 : 100;
      const combinedPassage = acc.passage
        ? `${acc.passage}\n${finalStagePayload.passage}`
        : finalStagePayload.passage;

      void submitLessonAttempt(lesson.lessonId, {
        sessionId: crypto.randomUUID(),
        grossWpm,
        netWpm,
        accuracy,
        totalErrors: sumErrors,
        rawCharacters: sumRaw,
        correctCharacters: sumCorrect,
        durationSeconds: Math.round(sumSeconds * 10) / 10,
        passage: combinedPassage.slice(0, 9999),
        keyTelemetry: telemetryList,
        telemetryOverflow: finalStagePayload.telemetryOverflow || mergedTelemetry.size > 100,
      });
    },
    [lesson.lessonId, submitLessonAttempt]
  );

  // React to untimed stage completion
  useEffect(() => {
    if (screenView !== "drill" || engineState !== "COMPLETED" || stageSubmittedRef.current) {
      return;
    }
    stageSubmittedRef.current = true;
    const state = useTypingEngineStore.getState();
    const payload = {
      totalStrokes: state.metrics.totalStrokes,
      correctStrokes: state.metrics.correctStrokes,
      incorrectStrokes: state.metrics.incorrectStrokes,
      durationSeconds: Math.max(0.2, state.metrics.elapsedSeconds),
      passage: state.targetText,
      keyTelemetry: state.telemetryCollector.getSummaries(),
      telemetryOverflow: state.telemetryCollector.isOverflow(),
    };

    const payloadTelemetry = payload.keyTelemetry ?? [];

    if (!isFinalStage) {
      const acc = accumulatedRef.current;
      acc.totalStrokes += payload.totalStrokes;
      acc.correctStrokes += payload.correctStrokes;
      acc.incorrectStrokes += payload.incorrectStrokes;
      acc.durationSeconds += payload.durationSeconds;
      acc.passage = acc.passage ? `${acc.passage}\n${payload.passage}` : payload.passage;
      for (const item of payloadTelemetry) {
        const prev = acc.telemetryMap.get(item.keyChar);
        if (prev) {
          acc.telemetryMap.set(item.keyChar, {
            keyChar: item.keyChar,
            opportunities: prev.opportunities + item.opportunities,
            errors: prev.errors + item.errors,
            totalLatencyMs: prev.totalLatencyMs + item.totalLatencyMs,
          });
        } else {
          acc.telemetryMap.set(item.keyChar, { ...item });
        }
      }
      setStageCompletedBanner(true);
    } else {
      finalizeEntireLesson({
        ...payload,
        keyTelemetry: payloadTelemetry,
      });
    }
  }, [engineState, finalizeEntireLesson, isFinalStage, screenView]);

  const handleAdvanceNextStage = () => {
    setStageCompletedBanner(false);
    setActiveStageIndex(activeStageIndex + 1);
  };

  const handlePause = useCallback(() => {
    if (useTypingEngineStore.getState().engineState === "RUNNING") {
      engineStore.pauseSession();
      setIsPauseModalOpen(true);
    }
  }, [engineStore]);

  const handleResume = useCallback(() => {
    setIsPauseModalOpen(false);
    if (useTypingEngineStore.getState().engineState === "PAUSED") {
      engineStore.resumeSession();
    }
  }, [engineStore]);

  const handleRestartLesson = useCallback(() => {
    accumulatedRef.current = {
      totalStrokes: 0,
      correctStrokes: 0,
      incorrectStrokes: 0,
      durationSeconds: 0,
      passage: "",
      telemetryMap: new Map(),
    };
    setIsPauseModalOpen(false);
    setStageCompletedBanner(false);
    startLessonDrill(0);
    initStageEngine(stages[0]!.practiceText);
  }, [initStageEngine, stages, startLessonDrill]);

  const { containerRef, focusSurface } = useKeystrokeCapture({
    isActive:
      screenView === "drill" &&
      !isPauseModalOpen &&
      !stageCompletedBanner &&
      (engineState === "IDLE" || engineState === "RUNNING"),
    allowPause: true,
    onEscape: () => {
      if (engineState === "RUNNING") {
        handlePause();
      } else if (engineState === "PAUSED") {
        handleResume();
      }
    },
    onClassifiedKey: (classification) => {
      if (classification.type === "MODIFIER") {
        lastOutcomeRef.current = "modifier";
        engineStore.handleClassifiedKey(classification);
        return;
      }
      const prevIncorrect = useTypingEngineStore.getState().metrics.incorrectStrokes;
      engineStore.handleClassifiedKey(classification);
      const nextIncorrect = useTypingEngineStore.getState().metrics.incorrectStrokes;
      const outcome = nextIncorrect > prevIncorrect ? "incorrect" : "correct";
      lastOutcomeRef.current = outcome;
      mechanicalAudioEngine.playKeystroke(
        classification.type === "BACKSPACE" ? "backspace" : outcome,
        mechanicalSoundEnabled
      );
    },
    onPhysicalKeyActivity: (activity) => {
      const code =
        activity.code && activity.code !== ""
          ? activity.code
          : activity.key === "Backspace"
            ? "Backspace"
            : (resolveKeyTarget(activity.key)?.primaryKeyId ?? activity.key);
      if (!code) return;
      typingVisualBridge.emit({
        code,
        phase: activity.phase,
        outcome: activity.phase === "down" ? lastOutcomeRef.current : "neutral",
        timestampMs: performance.now(),
      });
    },
  });

  useEffect(() => {
    if (screenView === "drill") {
      focusSurface();
    }
  }, [screenView, activeStageIndex, focusSurface]);

  // Esc inside Pause Modal resumes drill & focuses surface
  useEffect(() => {
    if (!isPauseModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) {
        e.preventDefault();
        handleResume();
        focusSurface();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [focusSurface, handleResume, isPauseModalOpen]);

  const expectedChar = characters[cursorIndex]?.char ?? activeStage.practiceText[0] ?? "f";
  const expectedTarget = useMemo(() => resolveKeyTarget(expectedChar), [expectedChar]);

  // SCR-304 Results View
  if (screenView === "results") {
    return (
      <div className="space-y-5 max-w-4xl mx-auto" data-testid="scr-304-lesson-results">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={onExitToRoadmap}>
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Back to Curriculum
          </Button>
          <span className="text-xs font-mono text-muted-foreground">SCR-304 • Lesson Results</span>
        </div>

        <Card className="border border-border shadow-md">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                {lastCompletion && (() => {
                  const trophyTier: TrophyTier =
                    lesson.isCapstone && lastCompletion.isPassed
                      ? "platinum"
                      : lastCompletion.starsEarned >= 3
                        ? "gold"
                        : lastCompletion.starsEarned === 2
                          ? "silver"
                          : "bronze";
                  return (
                    <div className="hidden sm:flex shrink-0 rounded-xl border border-border/60 bg-secondary/35 p-1">
                      <TrophyStage3D
                        tier={trophyTier}
                        celebrateOnLoad={lastCompletion.isPassed}
                        unlocked={lastCompletion.isPassed}
                        sizeClassName="w-24 h-24"
                        fallbackSize={56}
                        label={`${trophyTier} trophy for Lesson ${lesson.lessonNumber}`}
                      />
                    </div>
                  );
                })()}
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-primary">
                    Lesson {lesson.lessonNumber} • {lesson.moduleId}
                    {lesson.isCapstone ? " • CAPSTONE EXAM" : ""}
                  </span>
                  <CardTitle className="text-xl mt-1">{lesson.title}</CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Target: {lesson.targetWpm} WPM • Pass {lesson.passAccuracy}% • Mastery {lesson.masteryAccuracy}%
                  </CardDescription>
                </div>
              </div>

              {lastCompletion && (
                <div className="flex items-center gap-1" data-testid="lesson-stars-awarded">
                  {[1, 2, 3].map((s) => (
                    <span
                      key={s}
                      className={`text-xl ${
                        s <= lastCompletion.starsEarned
                          ? "text-amber-400"
                          : "text-muted-foreground/30"
                      }`}
                    >
                      ★
                    </span>
                  ))}
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {isSubmitting && (
              <p className="text-xs text-muted-foreground font-mono" data-testid="lesson-saving">
                Evaluating mastery and awarding XP offline...
              </p>
            )}

            {queuedOffline && (
              <div
                className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-600 dark:text-amber-400"
                data-testid="lesson-queued-offline"
              >
                Local backend offline — attempt queued securely in `%LOCALAPPDATA%\TypingTrainer\outbox` and will auto-sync when connected.
              </div>
            )}

            {submissionError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
                {submissionError}
              </div>
            )}

            {lastCompletion && (
              <div className="space-y-4">
                <div
                  className={`p-3.5 rounded-lg border flex items-center justify-between ${
                    lastCompletion.isPassed
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                      : "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400"
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    {lastCompletion.isPassed ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <AlertTriangle className="w-5 h-5" />
                    )}
                    <span>
                      {lastCompletion.isPassed
                        ? lesson.isCapstone
                          ? "Capstone Mastery Passed! Next module unlocked."
                          : "Lesson Completed! Progress saved."
                        : lesson.isCapstone
                          ? "Capstone requires >= 2★ (>= 95% accuracy & >= target WPM) to unlock next module."
                          : "Keep practicing — reach >= 90% accuracy to pass."}
                    </span>
                  </div>
                  <span
                    className="text-sm font-mono font-bold px-2.5 py-1 rounded bg-background/60 border border-border"
                    data-testid="lesson-xp-awarded"
                  >
                    +{lastCompletion.xpAwarded} XP Awarded
                  </span>
                </div>

                {/* Authoritative D5 XP Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-secondary/40 border border-border">
                    <span className="text-[10px] text-muted-foreground block">Adjusted Base XP</span>
                    <span className="font-mono font-bold">{lastCompletion.xpBreakdown.adjustedBaseXp} XP</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-secondary/40 border border-border">
                    <span className="text-[10px] text-muted-foreground block">
                      Daily Return ({lastCompletion.attemptNumberToday}/day)
                    </span>
                    <span className="font-mono font-bold">
                      {Math.round(lastCompletion.diminishingReturnsFactor * 100)}% ({lastCompletion.xpBreakdown.diminishedBaseXp} XP)
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-secondary/40 border border-border">
                    <span className="text-[10px] text-muted-foreground block">Milestones / Bonuses</span>
                    <span className="font-mono font-bold">
                      +{lastCompletion.xpBreakdown.firstTimeBonusXp +
                        lastCompletion.xpBreakdown.threeStarBonusXp +
                        lastCompletion.xpBreakdown.moduleMasteryBonusXp +
                        lastCompletion.xpBreakdown.dailyGoalBonusXp} XP
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-secondary/40 border border-border">
                    <span className="text-[10px] text-muted-foreground block">Quality Gate (&ge;30s &amp; 20w)</span>
                    <span className="font-mono font-bold">
                      {lastCompletion.xpBreakdown.qualityGateMet ? "Met" : "Not Met (Milestones Still Eligible)"}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
              <Button variant="outline" size="sm" onClick={handleRestartLesson} data-testid="btn-retry-lesson">
                <RotateCcw className="w-4 h-4 mr-1.5" />
                Retry Lesson
              </Button>
              <div className="flex items-center gap-2">
                {lastCompletion?.isPassed && nextLessonId && onOpenNextLesson && (
                  <Button
                    size="sm"
                    onClick={() => onOpenNextLesson(nextLessonId)}
                    data-testid="btn-next-lesson"
                  >
                    <Sparkles className="w-4 h-4 mr-1.5" />
                    Next Lesson
                  </Button>
                )}
                <Button variant="secondary" size="sm" onClick={onExitToRoadmap}>
                  Curriculum Roadmap
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // SCR-303 Live Guided Drill Stage
  return (
    <div className="space-y-4 max-w-5xl mx-auto" data-testid="scr-303-learning-drill">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onExitToBriefing}>
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Briefing
          </Button>
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
            Lesson {lesson.lessonNumber} • Stage {activeStageIndex + 1}/{stages.length}
          </span>
          <span className="text-xs font-semibold text-foreground">{activeStage.title}</span>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handlePause} disabled={engineState !== "RUNNING"}>
            <Pause className="w-3.5 h-3.5 mr-1" />
            Pause (Esc)
          </Button>
          <Button variant="ghost" size="sm" onClick={handleRestartLesson}>
            <RotateCcw className="w-3.5 h-3.5 mr-1" />
            Restart
          </Button>
        </div>
      </div>

      {/* Stage Focus Banner & Live HUD */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-2.5 rounded-lg bg-card border border-border flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-500" />
          <div>
            <span className="text-[10px] text-muted-foreground block">Elapsed</span>
            <span className="text-base font-mono font-bold">{activeSeconds.toFixed(1)}s</span>
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-card border border-border flex items-center gap-2">
          <Gauge className="w-4 h-4 text-sky-500" />
          <div>
            <span className="text-[10px] text-muted-foreground block">Net WPM (Target {lesson.targetWpm})</span>
            <span className="text-base font-mono font-bold text-primary">{metrics.netWpm}</span>
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-card border border-border flex items-center gap-2">
          <Target className="w-4 h-4 text-emerald-500" />
          <div>
            <span className="text-[10px] text-muted-foreground block">Accuracy</span>
            <span className="text-base font-mono font-bold">{metrics.accuracy.toFixed(1)}%</span>
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-card border border-border flex items-center gap-2">
          <Hand className="w-4 h-4 text-amber-500" />
          <div>
            <span className="text-[10px] text-muted-foreground block">Expected Finger</span>
            <span className="text-xs font-mono font-semibold">
              {expectedTarget
                ? expectedTarget.shiftBadgeText
                  ? `${expectedTarget.badgeText} + ${expectedTarget.shiftBadgeText}`
                  : expectedTarget.badgeText
                : "Ready"}
            </span>
          </div>
        </div>
      </div>

      <div className="px-3 py-2 rounded-lg bg-secondary/40 border border-border text-xs text-muted-foreground flex items-center gap-2">
        <Award className="w-4 h-4 text-primary shrink-0" />
        <span>{activeStage.focusPrompt}</span>
      </div>

      {/* Typing Surface */}
      <div className="relative">
        <div
          ref={containerRef}
          tabIndex={0}
          onClick={focusSurface}
          data-testid="learning-drill-canvas"
          aria-label="Guided Lesson Practice Surface"
          className="w-full min-h-[120px] rounded-xl border border-border bg-card px-5 py-5 font-mono text-lg leading-relaxed tracking-wide focus:outline-none focus:ring-2 focus:ring-primary cursor-text select-none"
        >
          {characters.map((node, idx) => {
            const isCaret = idx === cursorIndex;
            const cls =
              node.status === "correct"
                ? "text-sky-600 dark:text-sky-400"
                : node.status === "corrected"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : node.status === "incorrect"
                    ? "text-rose-600 dark:text-rose-400 underline decoration-rose-500"
                    : "text-muted-foreground";
            return (
              <span key={idx} className="relative inline">
                {isCaret && (
                  <span className="inline-block w-[2px] h-5 bg-primary align-middle mr-[1px] animate-pulse" />
                )}
                <span className={cls}>{node.char}</span>
              </span>
            );
          })}
        </div>

        {/* Inter-Stage Progression Modal (Module 4 Multi-Stage) */}
        {stageCompletedBanner && (
          <div
            className="absolute inset-0 bg-background/90 backdrop-blur-xs rounded-xl flex flex-col items-center justify-center gap-3 p-4 z-20 border border-primary/40"
            data-testid="stage-complete-banner"
          >
            <div className="flex items-center gap-2 text-emerald-500 font-semibold">
              <Flame className="w-5 h-5" />
              <span>
                Stage {activeStageIndex + 1} of {stages.length} Complete!
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Next: Stage {activeStageIndex + 2} — {stages[activeStageIndex + 1]?.title}
            </p>
            <Button size="sm" onClick={handleAdvanceNextStage} data-testid="btn-continue-stage">
              <Play className="w-4 h-4 mr-1.5" />
              Continue to Stage {activeStageIndex + 2}
            </Button>
          </div>
        )}

        {/* Pause Modal */}
        {isPauseModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Lesson Paused"
            className="absolute inset-0 bg-background/90 backdrop-blur-xs rounded-xl flex flex-col items-center justify-center gap-3 p-4 z-30 border border-border"
            data-testid="learning-pause-modal"
          >
            <h3 className="text-base font-bold">Lesson Drill Paused</h3>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={() => { handleResume(); focusSurface(); }}>
                Resume (Esc)
              </Button>
              <Button variant="outline" size="sm" onClick={handleRestartLesson}>
                Restart Lesson
              </Button>
              <Button variant="ghost" size="sm" onClick={onExitToRoadmap}>
                Exit
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Synchronized Instructional Solid 3D Hands & Keyboard (PO-253-02) */}
      <VisualStage3D
        activeChar={expectedChar}
        defaultHandMode="solid"
        defaultCameraPreset="learning-overhead"
        showCameraControls
        showPostureInsetFallback
        compactHeader
      />
    </div>
  );
}
