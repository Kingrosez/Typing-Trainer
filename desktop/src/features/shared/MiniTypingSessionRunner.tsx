import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, Clock, Gauge, Pause, RotateCcw, Target } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { VisualStage3D, typingVisualBridge } from "../../components/visuals/3d";
import { resolveKeyTarget } from "../../components/visuals";
import { useTypingEngineStore } from "../typing-engine";
import { useKeystrokeCapture } from "../typing-engine/hooks/useKeystrokeCapture";
import { useMonotonicTimer } from "../typing-engine/hooks/useMonotonicTimer";
import { useShellStore } from "../../store/useShellStore";
import { mechanicalAudioEngine } from "../../services/audio/mechanicalAudioEngine";
import { sessionService } from "../../services/api/sessionService";
import { enqueueTypingSessionOutbox } from "../../services/api/outboxService";
import type { KeyTelemetryDto, TypingSessionSubmissionRequest } from "../../services/api/types";

interface MiniTypingSessionRunnerProps {
  title: string;
  subtitle?: string;
  passage: string;
  sessionMode: "SKILL_DRILL" | "DEVELOPER_MODE";
  corpusType: string;
  smartAutoAdvance?: boolean;
  linesPerPage?: number;
  syntaxTokens?: boolean;
  onExit: () => void;
  onPersisted?: (xpEarned: number) => void;
}

export function MiniTypingSessionRunner({
  title,
  subtitle,
  passage,
  sessionMode,
  corpusType,
  smartAutoAdvance = false,
  linesPerPage = 0,
  syntaxTokens = false,
  onExit,
  onPersisted,
}: MiniTypingSessionRunnerProps) {
  const engineStore = useTypingEngineStore();
  const engineState = useTypingEngineStore((s) => s.engineState);
  const characters = useTypingEngineStore((s) => s.characters);
  const cursorIndex = useTypingEngineStore((s) => s.cursorIndex);
  const metrics = useTypingEngineStore((s) => s.metrics);
  const mechanicalSoundEnabled = useShellStore((s) => s.mechanicalSoundEnabled);

  const [isPausedOpen, setIsPausedOpen] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "queued" | "error">("idle");
  const [awardedXp, setAwardedXp] = useState<number>(0);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const submittedRef = useRef(false);
  const lastOutcomeRef = useRef<"correct" | "incorrect" | "modifier" | "neutral">("neutral");

  const startOrReset = useCallback(() => {
    const store = useTypingEngineStore.getState();
    if (store.engineState !== "IDLE") {
      store.resetSession();
    }
    store.initializeSession(passage, {
      mode: sessionMode === "DEVELOPER_MODE" ? "developer-mode" : "typing-test",
      smartAutoAdvance,
      allowPause: true,
    });
    submittedRef.current = false;
    setSaveState("idle");
    setAwardedXp(0);
    setSaveMessage(null);
    setIsPausedOpen(false);
  }, [passage, sessionMode, smartAutoAdvance]);

  useEffect(() => {
    startOrReset();
    return () => {
      const store = useTypingEngineStore.getState();
      if (store.engineState !== "IDLE") {
        store.resetSession();
      }
    };
  }, [startOrReset]);

  const { activeSeconds } = useMonotonicTimer({
    engineState,
    onTick: useCallback(() => {
      engineStore.tickTimer();
    }, [engineStore]),
    tickIntervalMs: 100,
  });

  // Persist completed drill/developer session with outbox resilience
  useEffect(() => {
    if (engineState !== "COMPLETED" || submittedRef.current) {
      return;
    }
    submittedRef.current = true;
    const st = useTypingEngineStore.getState();
    const sessionId = crypto.randomUUID();
    const summaries = st.telemetryCollector.getSummaries();
    const overflow = st.telemetryCollector.isOverflow();

    const telemetryBatch: KeyTelemetryDto[] = (summaries ?? []).map((t) => ({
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

    const request: TypingSessionSubmissionRequest = {
      sessionId,
      grossWpm: st.metrics.grossWpm,
      netWpm: st.metrics.netWpm,
      accuracy: st.metrics.accuracy,
      totalErrors: st.metrics.incorrectStrokes,
      rawCharacters: st.metrics.totalStrokes,
      correctCharacters: st.metrics.correctStrokes,
      durationSeconds: Math.max(0.2, st.metrics.elapsedSeconds),
      passage: st.targetText.slice(0, 9999),
      sessionMode,
      testDurationTarget: 60,
      corpusType,
      pauseCount: st.clock.getPauseCount(),
      cumulativePauseSeconds: st.clock.getCumulativePauseSeconds(),
      keyTelemetry: overflow ? undefined : telemetryBatch,
      telemetryOverflow: overflow,
    };

    setSaveState("saving");
    void sessionService
      .submitSession(request)
      .then((res) => {
        setSaveState("saved");
        setAwardedXp(res.xpEarned ?? 0);
        setSaveMessage("Saved to local SQLite history.");
        onPersisted?.(res.xpEarned ?? 0);
        void useShellStore.getState().hydrateFromBackend();
      })
      .catch(async () => {
        try {
          await enqueueTypingSessionOutbox(sessionId, request);
          await useShellStore.getState().refreshOutboxCount();
          setSaveState("queued");
          setSaveMessage("Backend offline — queued safely in local outbox.");
        } catch {
          setSaveState("error");
          setSaveMessage("Could not persist session.");
        }
      });
  }, [corpusType, engineState, onPersisted, sessionMode]);

  const { containerRef, focusSurface } = useKeystrokeCapture({
    isActive: !isPausedOpen && (engineState === "IDLE" || engineState === "RUNNING"),
    allowPause: true,
    onEscape: () => {
      const current = useTypingEngineStore.getState().engineState;
      if (current === "RUNNING") {
        engineStore.pauseSession();
        setIsPausedOpen(true);
      } else if (current === "PAUSED") {
        setIsPausedOpen(false);
        engineStore.resumeSession();
      }
    },
    onClassifiedKey: (classification) => {
      if (classification.type === "MODIFIER") {
        lastOutcomeRef.current = "modifier";
        engineStore.handleClassifiedKey(classification);
        return;
      }
      const prevErr = useTypingEngineStore.getState().metrics.incorrectStrokes;
      engineStore.handleClassifiedKey(classification);
      const nextErr = useTypingEngineStore.getState().metrics.incorrectStrokes;
      const outcome = nextErr > prevErr ? "incorrect" : "correct";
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
    focusSurface();
  }, [focusSurface]);

  // Compute bounded paginated lines for long Developer Mode files (D7-NU-02)
  const lineSlices = useMemo(() => {
    const lines: Array<{ start: number; end: number }> = [];
    let start = 0;
    for (let i = 0; i < characters.length; i++) {
      if (characters[i]?.char === "\n") {
        lines.push({ start, end: i + 1 });
        start = i + 1;
      }
    }
    if (start < characters.length || lines.length === 0) {
      lines.push({ start, end: characters.length });
    }
    if (linesPerPage <= 0 || lines.length <= linesPerPage) {
      return { pageIndex: 0, totalPages: 1, visibleLines: lines };
    }
    const currentLineIdx = lines.findIndex(
      (l) => cursorIndex >= l.start && cursorIndex < l.end
    );
    const activeLine = currentLineIdx >= 0 ? currentLineIdx : lines.length - 1;
    const pageIndex = Math.floor(activeLine / linesPerPage);
    const totalPages = Math.ceil(lines.length / linesPerPage);
    const sliceStart = pageIndex * linesPerPage;
    return {
      pageIndex,
      totalPages,
      visibleLines: lines.slice(sliceStart, sliceStart + linesPerPage),
    };
  }, [characters, cursorIndex, linesPerPage]);

  const activeChar = characters[cursorIndex]?.char ?? passage[0] ?? " ";

  return (
    <div className="space-y-4" data-testid="mini-typing-runner">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onExit}>
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Back
          </Button>
          <div>
            <h2 className="text-base font-bold text-foreground">{title}</h2>
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {linesPerPage > 0 && lineSlices.totalPages > 1 && (
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-secondary border border-border">
              Page {lineSlices.pageIndex + 1} / {lineSlices.totalPages}
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (engineState === "RUNNING") {
                engineStore.pauseSession();
                setIsPausedOpen(true);
              }
            }}
            disabled={engineState !== "RUNNING"}
          >
            <Pause className="w-3.5 h-3.5 mr-1" />
            Pause
          </Button>
          <Button variant="outline" size="sm" onClick={() => { startOrReset(); focusSurface(); }}>
            <RotateCcw className="w-3.5 h-3.5 mr-1" />
            Restart
          </Button>
        </div>
      </div>

      {/* Live Metrics */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-2.5 rounded-lg bg-card border border-border flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-500" />
          <div>
            <span className="text-[10px] text-muted-foreground block">Elapsed</span>
            <span className="font-mono font-bold text-sm">{activeSeconds.toFixed(1)}s</span>
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-card border border-border flex items-center gap-2">
          <Gauge className="w-4 h-4 text-sky-500" />
          <div>
            <span className="text-[10px] text-muted-foreground block">Net WPM</span>
            <span className="font-mono font-bold text-sm text-primary" data-testid="runner-net-wpm">
              {metrics.netWpm}
            </span>
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-card border border-border flex items-center gap-2">
          <Target className="w-4 h-4 text-emerald-500" />
          <div>
            <span className="text-[10px] text-muted-foreground block">Accuracy</span>
            <span className="font-mono font-bold text-sm" data-testid="runner-accuracy">
              {metrics.accuracy.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      {/* Typing Canvas */}
      <div className="relative">
        <div
          ref={containerRef}
          tabIndex={0}
          onClick={focusSurface}
          data-testid="runner-canvas"
          aria-label={`${title} Practice Surface`}
          className={`w-full min-h-[150px] rounded-xl border border-border bg-card px-5 py-4 font-mono ${
            syntaxTokens ? "text-sm leading-6" : "text-base leading-7"
          } whitespace-pre-wrap focus:outline-none focus:ring-2 focus:ring-primary cursor-text select-none`}
        >
          {lineSlices.visibleLines.map((line, lIdx) => (
            <div key={`${lineSlices.pageIndex}-${lIdx}`} className="min-h-[1.5rem]">
              {Array.from({ length: line.end - line.start }).map((_, offset) => {
                const idx = line.start + offset;
                const node = characters[idx];
                if (!node) return null;
                const isCaret = idx === cursorIndex;
                const cls =
                  node.status === "correct"
                    ? "text-sky-600 dark:text-sky-400"
                    : node.status === "corrected"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : node.status === "incorrect"
                        ? "text-rose-600 dark:text-rose-400 bg-rose-500/10 underline decoration-rose-500"
                        : "text-muted-foreground";
                return (
                  <span key={idx} className="relative inline">
                    {isCaret && (
                      <span className="inline-block w-[2px] h-5 bg-primary align-middle mr-[1px] animate-pulse" />
                    )}
                    <span className={cls}>
                      {node.char === "\n" ? "↵\n" : node.char}
                    </span>
                  </span>
                );
              })}
            </div>
          ))}
        </div>

        {isPausedOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Session Paused"
            className="absolute inset-0 bg-background/90 backdrop-blur-xs rounded-xl flex flex-col items-center justify-center gap-3 z-20 border border-border"
          >
            <p className="text-sm font-semibold">Practice Paused</p>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => {
                  setIsPausedOpen(false);
                  engineStore.resumeSession();
                  focusSurface();
                }}
              >
                Resume (Esc)
              </Button>
              <Button variant="outline" size="sm" onClick={onExit}>
                Exit
              </Button>
            </div>
          </div>
        )}
      </div>

      {engineState === "COMPLETED" && (
        <Card className="border border-emerald-500/40 bg-emerald-500/5" data-testid="runner-complete-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
              <span>Practice Session Completed</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <div className="font-mono">
                Net WPM: <strong>{metrics.netWpm}</strong> • Accuracy:{" "}
                <strong>{metrics.accuracy.toFixed(1)}%</strong> • Duration:{" "}
                <strong>{metrics.elapsedSeconds.toFixed(1)}s</strong>
              </div>
              <div className="text-muted-foreground">
                {saveState === "saving" && "Saving offline..."}
                {saveState === "saved" && `${saveMessage} (+${awardedXp} XP awarded)`}
                {(saveState === "queued" || saveState === "error") && saveMessage}
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => { startOrReset(); focusSurface(); }}>
                Practice Again
              </Button>
              <Button variant="outline" size="sm" onClick={onExit}>
                Done
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <VisualStage3D
        activeChar={activeChar}
        defaultHandMode="ghost"
        showCameraControls={false}
        compactHeader
      />
    </div>
  );
}
