import { useCallback, useEffect, useRef, useState } from "react";
import { PageHeader } from "../components/layout/PageHeader";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { ArrowLeft, Pause, Play, RotateCcw, Shield } from "lucide-react";
import { Stylized3DEmblem, VisualAssetBoundary, type EmblemVariant } from "../components/visuals";
import { TrophyStage3D } from "../components/visuals/3d";
import { gameService, type GameScoreDto } from "../services/api/featureServices";
import { apiClient } from "../services/api/apiClient";
import { useOptionalBackendHealth } from "../hooks/backendHealthContext";

type GameId = "meteor-descent" | "ghost-typist" | "word-cascade";

interface GameVisualItem {
  id: GameId;
  title: string;
  tagline: string;
  emblem: EmblemVariant;
  difficulty: string;
  status: string;
}

interface FallingWord {
  id: number;
  word: string;
  y: number; // 0..100 percent
  x: number; // 10..80 percent
  speed: number;
}

const ARCADE_WORDS = [
  "alpha", "syntax", "rhythm", "matrix", "kernel", "branch", "typing", "focus",
  "swift", "cadet", "vector", "anchor", "quartz", "beacon", "signal", "stream",
  "pulse", "logic", "cloud", "frame", "cipher", "sprint", "zenith", "horizon",
];

const GAMES: ReadonlyArray<GameVisualItem> = [
  {
    id: "meteor-descent",
    title: "Meteor Descent",
    tagline: "Destroy descending word meteors before they strike the city shield.",
    emblem: "game-meteor",
    difficulty: "Fast-Paced",
    status: "Arcade Arena",
  },
  {
    id: "ghost-typist",
    title: "Ghost Typist",
    tagline: "Race against a 60 WPM shadow pacer across crisp wave targets.",
    emblem: "game-ghost",
    difficulty: "Competitive",
    status: "Race Arena",
  },
  {
    id: "word-cascade",
    title: "Word Cascade",
    tagline: "High-accuracy cascade where typing precision maintains combo streaks.",
    emblem: "game-cascade",
    difficulty: "Precision",
    status: "Survival Arena",
  },
];

export function TypingGames() {
  const backendHealth = useOptionalBackendHealth();
  const [activeGame, setActiveGame] = useState<GameVisualItem | null>(null);
  const [scores, setScores] = useState<GameScoreDto[]>([]);

  const [words, setWords] = useState<FallingWord[]>([]);
  const [typedInput, setTypedInput] = useState("");
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [hits, setHits] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const nextIdRef = useRef(1);
  const scoreSubmittedRef = useRef(false);

  const refreshScores = useCallback(async () => {
    if (!apiClient.isConnected()) return;
    try {
      const res = await gameService.listScores();
      setScores(res.items ?? []);
    } catch {
      // ignore if offline
    }
  }, []);

  useEffect(() => {
    if (apiClient.isConnected() || backendHealth?.state === "Online") {
      if (apiClient.isConnected()) {
        void refreshScores();
      }
    }
  }, [backendHealth?.state, refreshScores]);

  const startGame = (game: GameVisualItem) => {
    scoreSubmittedRef.current = false;
    nextIdRef.current = 1;
    setActiveGame(game);
    setScore(0);
    setLives(5);
    setPaused(false);
    setGameOver(false);
    setHits(0);
    setAttempts(0);
    setElapsedSec(0);
    setTypedInput("");
    setWords([
      {
        id: nextIdRef.current++,
        word: ARCADE_WORDS[0]!,
        y: 8,
        x: 20,
        speed: game.id === "meteor-descent" ? 1.8 : 1.4,
      },
      {
        id: nextIdRef.current++,
        word: ARCADE_WORDS[1]!,
        y: 2,
        x: 58,
        speed: game.id === "meteor-descent" ? 1.6 : 1.2,
      },
    ]);
  };

  // Fixed-cadence game loop with pause & Game Over freeze (Esc supported)
  useEffect(() => {
    if (!activeGame || paused || gameOver) {
      return;
    }
    const timer = setInterval(() => {
      setElapsedSec((s) => s + 0.15);
      setWords((prev) => {
        const updated: FallingWord[] = [];
        let lostLife = 0;
        for (const item of prev) {
          const nextY = item.y + item.speed;
          if (nextY >= 92) {
            lostLife += 1;
          } else {
            updated.push({ ...item, y: nextY });
          }
        }
        if (lostLife > 0) {
          setLives((l) => {
            const rem = Math.max(0, l - lostLife);
            if (rem === 0) setGameOver(true);
            return rem;
          });
        }
        if (updated.length < 3) {
          const idx = (nextIdRef.current * 7) % ARCADE_WORDS.length;
          updated.push({
            id: nextIdRef.current++,
            word: ARCADE_WORDS[idx]!,
            y: 4,
            x: 12 + ((nextIdRef.current * 23) % 68),
            speed: (activeGame.id === "word-cascade" ? 1.4 : 1.7) + Math.min(1.5, score / 2000),
          });
        }
        return updated;
      });
    }, 150);
    return () => clearInterval(timer);
  }, [activeGame, paused, gameOver, score]);

  // Escape pauses/resumes game cleanly
  useEffect(() => {
    if (!activeGame || gameOver) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeGame, gameOver]);

  // Submit high score to isolated game_high_scores table on Game Over
  useEffect(() => {
    if (!activeGame || !gameOver || scoreSubmittedRef.current) return;
    scoreSubmittedRef.current = true;
    const accuracy = attempts > 0 ? Math.min(100, Math.round((hits / attempts) * 1000) / 10) : 100;
    const wpm = elapsedSec > 1 ? Math.round(((hits * 5) / 5 / (elapsedSec / 60)) * 10) / 10 : 0;
    if (apiClient.isConnected() && score > 0) {
      void gameService
        .submitScore({ gameId: activeGame.id, score, wpm, accuracy })
        .then(() => refreshScores())
        .catch(() => {});
    }
  }, [activeGame, attempts, elapsedSec, gameOver, hits, refreshScores, score]);

  const handleTypingChange = (value: string) => {
    if (paused || gameOver) return;
    const cleaned = value.trim().toLowerCase();
    setTypedInput(value);
    const match = words.find((w) => w.word === cleaned);
    if (match) {
      setWords((prev) => prev.filter((w) => w.id !== match.id));
      setScore((s) => s + match.word.length * 25);
      setHits((h) => h + 1);
      setAttempts((a) => a + 1);
      setTypedInput("");
    }
  };

  if (activeGame) {
    const accuracy = attempts > 0 ? Math.round((hits / attempts) * 100) : 100;
    return (
      <div className="space-y-4 max-w-4xl mx-auto" data-testid="typing-game-arena">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => setActiveGame(null)}>
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            All Games
          </Button>
          <div className="flex items-center gap-3 text-xs font-mono">
            <span>Score: <strong data-testid="game-score-value">{score}</strong></span>
            <span>Accuracy: <strong>{accuracy}%</strong></span>
            <span className="inline-flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-emerald-500" />
              Shields: <strong>{lives}</strong>
            </span>
            <Button size="sm" variant="outline" onClick={() => setPaused((p) => !p)}>
              <Pause className="w-3.5 h-3.5 mr-1" />
              {paused ? "Resume" : "Pause (Esc)"}
            </Button>
          </div>
        </div>

        <Card className="border border-border overflow-hidden">
          <CardHeader className="pb-2 border-b border-border bg-secondary/20">
            <CardTitle className="text-base">{activeGame.title}</CardTitle>
            <CardDescription className="text-xs">
              Type falling target words to clear them. Scores are recorded separately from official Personal Best benchmarks.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 relative h-[320px] bg-slate-950 text-white overflow-hidden">
            {words.map((w) => (
              <div
                key={w.id}
                className="absolute px-2.5 py-1 rounded-md bg-blue-600/80 border border-sky-400/50 font-mono text-xs font-bold shadow"
                style={{ top: `${w.y}%`, left: `${w.x}%` }}
              >
                {w.word}
              </div>
            ))}

            {paused && !gameOver && (
              <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center gap-2 z-20">
                <span className="text-sm font-bold">Game Paused</span>
                <Button size="sm" onClick={() => { setPaused(false); inputRef.current?.focus(); }}>
                  Resume
                </Button>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center gap-3 z-20">
                <TrophyStage3D
                  tier="gold"
                  celebrateOnLoad={score > 0}
                  unlocked={score > 0}
                  sizeClassName="w-28 h-28"
                  fallbackSize={56}
                  label="Arcade game trophy"
                />
                <div className="text-lg font-bold">Final Score: {score}</div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => startGame(activeGame)}>
                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                    Play Again
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setActiveGame(null)}>
                    Exit
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex gap-2">
          <input
            ref={inputRef}
            autoFocus
            type="text"
            value={typedInput}
            disabled={paused || gameOver}
            onChange={(e) => handleTypingChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && typedInput.trim()) {
                setAttempts((a) => a + 1);
                setTypedInput("");
              }
            }}
            placeholder="Type active target words here..."
            aria-label="Game Word Input"
            className="flex-1 px-4 py-2.5 rounded-lg border border-border bg-card font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Typing Games"
        subtitle="Gamified typing mechanics designed to test speed and accuracy under pressure."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {GAMES.map((g) => {
          const topScore = scores.find((s) => s.gameId === g.id);
          return (
            <Card
              key={g.title}
              className="border border-border hover:border-primary/50 transition-all flex flex-col justify-between shadow-xs group"
              data-testid={`game-card-${g.emblem}`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-medium text-primary bg-primary/10 px-2 py-0.5 rounded">
                    {g.difficulty}
                  </span>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    {topScore ? `High: ${topScore.score}` : g.status}
                  </span>
                </div>
                <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-secondary/60 border border-border/60 mb-3 group-hover:scale-105 transition-transform">
                  <VisualAssetBoundary assetName={`${g.title} Emblem`} fallbackContent={null}>
                    <Stylized3DEmblem variant={g.emblem} size={40} label={`${g.title} 3D badge`} />
                  </VisualAssetBoundary>
                </div>
                <CardTitle className="text-base">{g.title}</CardTitle>
                <CardDescription className="text-xs leading-relaxed">
                  {g.tagline}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <Button
                  size="sm"
                  className="w-full space-x-1.5"
                  data-testid={`btn-play-${g.id}`}
                  onClick={() => startGame(g)}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play Game</span>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export default TypingGames;
