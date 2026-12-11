import { useEffect, useMemo, useRef, useState } from "react";
import { useInRouterContext, useLocation } from "react-router-dom";
import { PageHeader } from "../components/layout/PageHeader";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Stylized3DEmblem, VisualAssetBoundary, type EmblemVariant } from "../components/visuals";
import { MiniTypingSessionRunner } from "../features/shared/MiniTypingSessionRunner";
import { normalizeCorpusText } from "../features/typing-engine/utils/normalizeCorpusText";
import { exerciseService, type ExerciseDto } from "../services/api/featureServices";
import { apiClient } from "../services/api/apiClient";
import { useOptionalBackendHealth } from "../hooks/backendHealthContext";
import { Play, Plus, Target, Trash2, Upload } from "lucide-react";

const MAX_IMPORT_BYTES = 500 * 1024; // D6 500KB UTF-8 text import guardrail

interface DrillCategoryItem {
  title: string;
  subtitle: string;
  emblem: EmblemVariant;
  tag: string;
  categoryFilter: string;
  fallbackPassage: string;
}

const DRILL_CATEGORIES: ReadonlyArray<DrillCategoryItem> = [
  {
    title: "Trigram & Bigram Isolation",
    subtitle: "Frequent English syllables (TH, HE, IN, ER, AN, RE, ND)",
    emblem: "drill-bigram",
    tag: "Muscle Memory",
    categoryFilter: "N_GRAM",
    fallbackPassage:
      "the there their that this with then than when where which while what from form into through thought every never center.",
  },
  {
    title: "Weak Finger Precision",
    subtitle: "Dedicated drills for left and right pinky and ring finger reaches",
    emblem: "drill-pinky",
    tag: "Biomechanics",
    categoryFilter: "WEAK_KEY",
    fallbackPassage:
      "aqua zebra puzzle jazz quartz quick azure plaza zero zippy pixel complex exact box wax lazy haze amaze breeze squeeze.",
  },
  {
    title: "Speed Bursts & Accelerators",
    subtitle: "Short rhythmic bursts designed to build fluid alternation",
    emblem: "drill-velocity",
    tag: "Velocity",
    categoryFilter: "DRILL",
    fallbackPassage:
      "ask dad; fall lad; sad flask; glad jade; ask a lad; half a glass; fall back slowly and keep crisp steady rhythm across both hands.",
  },
  {
    title: "Punctuation & Capitalization",
    subtitle: "Shift-key rhythm, quotation marks, parentheses, and compound hyphens",
    emblem: "drill-punctuation",
    tag: "Accuracy",
    categoryFilter: "PUNCTUATION",
    fallbackPassage:
      "\"Stay calm,\" said the instructor; \"accuracy builds sustainable speed.\" Keep pauses short, focus crisp, and hands relaxed!",
  },
];

function generateWeakKeyPassage(keys: string[]): string {
  const cleanKeys = keys
    .map((k) => k.trim().toLowerCase())
    .filter((k) => k.length === 1 && /[a-z0-9;,.'/?!-]/.test(k));
  if (cleanKeys.length === 0) {
    return "the quick brown fox jumps over lazy dogs while building accurate rhythm across weak keys.";
  }
  const wordBank = [
    "quick", "quartz", "puzzle", "jigsaw", "frame", "vivid", "pixel", "zebra",
    "focus", "rhythm", "calm", "steady", "anchor", "finger", "keyboard", "sprint",
    "cascade", "hazard", "spark", "mixed", "bright", "motion", "exact", "glide",
    "typing", "clean", "syntax", "balance", "level", "quest", "vault", "wonder",
  ];
  const matched = wordBank.filter((w) => cleanKeys.some((k) => w.includes(k)));
  const drillPool = matched.length > 0 ? matched : wordBank.slice(0, 8);
  const tokens: string[] = [];
  cleanKeys.forEach((k) => {
    tokens.push(`${k}${k}${k}`, `a${k}f`, `j${k};`);
  });
  for (let i = 0; i < 16; i++) {
    tokens.push(drillPool[i % drillPool.length]!);
  }
  return tokens.join(" ");
}

export function SkillDrills() {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return <RoutedSkillDrills />;
  }
  return <SkillDrillsContent initialKeys={[]} />;
}

function RoutedSkillDrills() {
  const location = useLocation();
  const keys = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const raw = params.get("keys");
    if (!raw) return [];
    return raw.split(",").map((s) => decodeURIComponent(s).trim()).filter(Boolean);
  }, [location.search]);

  return <SkillDrillsContent initialKeys={keys} />;
}

function SkillDrillsContent({ initialKeys }: { initialKeys: string[] }) {
  const backendHealth = useOptionalBackendHealth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [exercises, setExercises] = useState<ExerciseDto[]>([]);
  const [targetKeys, setTargetKeys] = useState<string[]>(initialKeys);
  const [activeDrill, setActiveDrill] = useState<{ title: string; subtitle: string; passage: string } | null>(null);
  const [customTitle, setCustomTitle] = useState("");
  const [customText, setCustomText] = useState("");
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    if (initialKeys.length > 0) {
      setTargetKeys(initialKeys);
    }
  }, [initialKeys]);

  const loadExercises = async () => {
    if (!apiClient.isConnected()) return;
    try {
      const res = await exerciseService.listExercises({ size: 50 });
      setExercises(res.items ?? []);
    } catch {
      // Fallback cleanly to category drills
    }
  };

  useEffect(() => {
    if (apiClient.isConnected() || backendHealth?.state === "Online") {
      if (apiClient.isConnected()) {
        void loadExercises();
      }
    }
  }, [backendHealth?.state]);

  const handleImportTextFile = async (file: File) => {
    setImportError(null);
    if (file.size > MAX_IMPORT_BYTES) {
      setImportError("Imported text file exceeds 500 KB maximum limit.");
      return;
    }
    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith(".txt") && !lowerName.endsWith(".md")) {
      setImportError("Only .txt and .md UTF-8 plain text files are supported.");
      return;
    }
    try {
      const raw = await file.text();
      if (raw.includes("\u0000")) {
        setImportError("Binary or null-byte content rejected.");
        return;
      }
      const normalized = normalizeCorpusText(raw, { mode: "standard" });
      if (normalized.length < 10) {
        setImportError("Imported passage must contain at least 10 printable characters.");
        return;
      }
      setCustomTitle(file.name.replace(/\.(txt|md)$/i, "").slice(0, 80) || "Imported Drill");
      setCustomText(normalized.slice(0, 10000));
    } catch {
      setImportError("Failed reading UTF-8 text file.");
    }
  };

  const handleSaveCustomExercise = async () => {
    const cleanTitle = customTitle.trim();
    const cleanContent = normalizeCorpusText(customText, { mode: "standard" });
    if (!cleanTitle || cleanContent.length < 10) {
      setImportError("Provide a title and at least 10 characters of drill text.");
      return;
    }
    if (!apiClient.isConnected()) {
      // Launch offline immediately if backend disconnected
      setActiveDrill({
        title: cleanTitle,
        subtitle: "Custom Offline Drill",
        passage: cleanContent,
      });
      return;
    }
    try {
      const created = await exerciseService.createExercise({
        title: cleanTitle,
        category: "CUSTOM",
        level: "INTERMEDIATE",
        content: cleanContent,
        language: "en",
        tags: ["custom"],
      });
      setCustomTitle("");
      setCustomText("");
      setImportError(null);
      await loadExercises();
      setActiveDrill({
        title: created.title,
        subtitle: "Custom Saved Exercise",
        passage: created.content,
      });
    } catch (err: unknown) {
      setImportError(err instanceof Error ? err.message : "Failed saving custom exercise.");
    }
  };

  const handleDeleteExercise = async (id: string) => {
    if (!apiClient.isConnected()) return;
    try {
      await exerciseService.deleteExercise(id);
      await loadExercises();
    } catch {
      // ignore
    }
  };

  if (activeDrill) {
    return (
      <MiniTypingSessionRunner
        title={activeDrill.title}
        subtitle={activeDrill.subtitle}
        passage={activeDrill.passage}
        sessionMode="SKILL_DRILL"
        corpusType="DRILL"
        onExit={() => setActiveDrill(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Skill Drills"
        subtitle="Deterministic weak-key remediation, biomechanics drills, and custom plain-text practice."
      />

      {/* GAP-07 Adaptive Weak-Key Remediation Banner */}
      <Card
        className="border border-primary/30 bg-primary/5"
        data-testid="skill-drills-adaptive-banner"
      >
        <CardContent className="py-4 px-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Target className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-sm font-semibold text-foreground">
                {targetKeys.length > 0
                  ? `Targeted Weak-Key Remediation: ${targetKeys.map((k) => k.toUpperCase()).join(", ")}`
                  : "Adaptive Weak-Key Generator"}
              </div>
              <p className="text-xs text-muted-foreground">
                {targetKeys.length > 0
                  ? "Custom deterministic remediation sequence built directly from your recent error telemetry."
                  : "Practice common weak-key combinations or arrive directly from any Results Scorecard weak-key alert."}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            data-testid="btn-launch-weak-key-drill"
            onClick={() =>
              setActiveDrill({
                title:
                  targetKeys.length > 0
                    ? `Weak-Key Drill (${targetKeys.join(", ")})`
                    : "Pinky & Edge Stability Remediation",
                subtitle: "Deterministic Weak-Key Drill (SKILL_DRILL)",
                passage: generateWeakKeyPassage(targetKeys),
              })
            }
          >
            <Play className="w-3.5 h-3.5 mr-1.5 fill-current" />
            Launch Remediation Drill
          </Button>
        </CardContent>
      </Card>

      {/* Core 3D Category Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="drill-library-panel">
        {DRILL_CATEGORIES.map((drill) => {
          const matchingBackend = exercises.find((ex) => ex.category === drill.categoryFilter);
          return (
            <Card
              key={drill.title}
              className="border border-border hover:border-primary/50 transition-all shadow-xs"
              data-testid={`drill-card-${drill.emblem}`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-medium text-primary bg-primary/10 px-2 py-0.5 rounded">
                    {drill.tag}
                  </span>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    {drill.categoryFilter}
                  </span>
                </div>
                <div className="flex items-center space-x-3 pt-1">
                  <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-secondary/60 border border-border/60 shrink-0">
                    <VisualAssetBoundary assetName={`${drill.title} Emblem`} fallbackContent={null}>
                      <Stylized3DEmblem
                        variant={drill.emblem}
                        size={38}
                        label={`${drill.title} 3D emblem`}
                      />
                    </VisualAssetBoundary>
                  </div>
                  <div>
                    <CardTitle className="text-base">{drill.title}</CardTitle>
                    <CardDescription className="text-xs leading-relaxed">
                      {drill.subtitle}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  onClick={() =>
                    setActiveDrill({
                      title: matchingBackend?.title ?? drill.title,
                      subtitle: `${drill.tag} • Skill Drill`,
                      passage: matchingBackend?.content ?? drill.fallbackPassage,
                    })
                  }
                >
                  <Play className="w-3.5 h-3.5 mr-1.5" />
                  Start Drill
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Custom Exercise Library + Safe 500KB UTF-8 Text Importer */}
      <Card className="border border-border">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Plus className="w-4 h-4 text-primary" />
            <span>Custom Drill Builder &amp; UTF-8 Importer</span>
          </CardTitle>
          <CardDescription className="text-xs">
            Create or import `.txt` / `.md` practice passages up to 500 KB, persisted safely in local SQLite.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="Drill title..."
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              maxLength={120}
              className="flex-1 px-3 py-1.5 rounded-md border border-border bg-background text-xs"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,text/plain"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImportTextFile(file);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-3.5 h-3.5 mr-1.5" />
              Import .txt / .md
            </Button>
          </div>
          <textarea
            rows={3}
            placeholder="Paste or type custom drill text (minimum 10 characters)..."
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-border bg-background text-xs font-mono"
          />
          {importError && <p className="text-xs text-rose-500">{importError}</p>}
          <div className="flex justify-end">
            <Button size="sm" onClick={() => void handleSaveCustomExercise()}>
              Save &amp; Practice Custom Drill
            </Button>
          </div>

          {exercises.filter((e) => !e.bundled).length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-border">
              {exercises
                .filter((e) => !e.bundled)
                .map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-md bg-secondary/30 border border-border text-xs"
                  >
                    <span className="font-medium truncate">{ex.title}</span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          setActiveDrill({
                            title: ex.title,
                            subtitle: "Custom Exercise",
                            passage: ex.content,
                          })
                        }
                      >
                        Practice
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete ${ex.title}`}
                        onClick={() => void handleDeleteExercise(ex.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default SkillDrills;
