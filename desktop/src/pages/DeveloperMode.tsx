import { useEffect, useRef, useState } from "react";
import { PageHeader } from "../components/layout/PageHeader";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Code2, Play, Trash2, Upload } from "lucide-react";
import { Stylized3DEmblem, VisualAssetBoundary, type EmblemVariant } from "../components/visuals";
import { MiniTypingSessionRunner } from "../features/shared/MiniTypingSessionRunner";
import { normalizeCorpusText } from "../features/typing-engine/utils/normalizeCorpusText";
import { developerService, type DeveloperSnippetDto } from "../services/api/featureServices";
import { apiClient } from "../services/api/apiClient";
import { useOptionalBackendHealth } from "../hooks/backendHealthContext";

interface DevTrackItem {
  id: string;
  languageKey: string;
  name: string;
  emblem: EmblemVariant;
  description: string;
  symbolFocus: string;
  fallbackSnippet: string;
}

const DEV_TRACKS: ReadonlyArray<DevTrackItem> = [
  {
    id: "java",
    languageKey: "java",
    name: "Java",
    emblem: "dev-java",
    description: "Static typing, object-oriented hierarchies, lambda streams, annotations, and semicolons.",
    symbolFocus: "@ ( ) . ; :: -> { }",
    fallbackSnippet:
      "public record SessionSummary(String id, double netWpm) {}\n\npublic List<SessionSummary> top(List<SessionSummary> items) {\n    return items.stream().filter(s -> s.netWpm() >= 50.0).toList();\n}",
  },
  {
    id: "typescript",
    languageKey: "typescript",
    name: "TypeScript",
    emblem: "dev-ts",
    description: "Type annotations, generics, interfaces, union types, and modern arrow function syntax.",
    symbolFocus: "< > { } [ ] => : ;",
    fallbackSnippet:
      "export type Result<T> = { ok: true; value: T } | { ok: false; error: string };\n\nexport const unwrap = <T>(res: Result<T>, fallback: T): T => {\n  return res.ok ? res.value : fallback;\n};",
  },
  {
    id: "json",
    languageKey: "json",
    name: "JSON",
    emblem: "dev-js",
    description: "Structured configuration schemas, nested quotes, colons, brackets, and strict delimiters.",
    symbolFocus: "{ } [ ] \" : , true false",
    fallbackSnippet:
      "{\n  \"productName\": \"Typing Trainer\",\n  \"offlineOnly\": true,\n  \"loopbackHost\": \"127.0.0.1\",\n  \"maxRetries\": 3\n}",
  },
  {
    id: "python",
    languageKey: "python",
    name: "Python",
    emblem: "dev-python",
    description: "Semantic indentation, colons, list comprehensions, decorators, and snake_case naming.",
    symbolFocus: ": [ ] ( ) _ # @",
    fallbackSnippet:
      "def moving_avg(values: list[float], window: int) -> list[float]:\n    if window <= 0 or len(values) < window:\n        return []\n    return [round(sum(values[i:i+window]) / window, 1) for i in range(len(values) - window + 1)]",
  },
  {
    id: "sql",
    languageKey: "sql",
    name: "SQL",
    emblem: "dev-sql",
    description: "Relational database queries, uppercase DDL/DML keywords, joins, and aggregates.",
    symbolFocus: ", ( ) ' ; * = != >=",
    fallbackSnippet:
      "SELECT\n    key_char,\n    SUM(opportunities) AS attempts,\n    SUM(errors) AS errors\nFROM key_telemetry\nGROUP BY key_char\nHAVING SUM(opportunities) >= 20;",
  },
  {
    id: "rust",
    languageKey: "rust",
    name: "Rust",
    emblem: "dev-rust",
    description: "Memory safety, explicit lifetimes, pattern matching, macro calls, and dense operators.",
    symbolFocus: "& ' :: -> => | ! { }",
    fallbackSnippet:
      "pub fn next_state(phase: &str) -> Result<&'static str, &'static str> {\n    match phase {\n        \"Idle\" => Ok(\"Starting\"),\n        \"Starting\" => Ok(\"Running\"),\n        _ => Err(\"invalid transition\"),\n    }\n}",
  },
];

export function DeveloperMode() {
  const backendHealth = useOptionalBackendHealth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [snippets, setSnippets] = useState<DeveloperSnippetDto[]>([]);
  const [activeSnippet, setActiveSnippet] = useState<{ title: string; language: string; content: string } | null>(null);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadLang, setUploadLang] = useState("typescript");
  const [uploadContent, setUploadContent] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);

  const loadSnippets = async () => {
    if (!apiClient.isConnected()) return;
    try {
      const list = await developerService.listSnippets();
      setSnippets(list);
    } catch {
      // Fallback safely to built-in track samples
    }
  };

  useEffect(() => {
    if (apiClient.isConnected() || backendHealth?.state === "Online") {
      if (apiClient.isConnected()) {
        void loadSnippets();
      }
    }
  }, [backendHealth?.state]);

  const handleFileUpload = async (file: File) => {
    setUploadError(null);
    if (file.size > 100 * 1024) {
      setUploadError("Code snippet file exceeds 100 KB limit.");
      return;
    }
    try {
      const text = await file.text();
      if (text.includes("\u0000")) {
        setUploadError("Binary content rejected.");
        return;
      }
      const normalized = normalizeCorpusText(text, { mode: "developer" });
      if (normalized.length < 10) {
        setUploadError("Code snippet must contain at least 10 characters.");
        return;
      }
      setUploadTitle(file.name.slice(0, 80));
      setUploadContent(normalized);
    } catch {
      setUploadError("Failed reading UTF-8 source file.");
    }
  };

  const handleSaveAndLaunchCustom = async () => {
    setUploadError(null);
    const normalized = normalizeCorpusText(uploadContent, { mode: "developer" });
    if (!uploadTitle.trim() || normalized.length < 10) {
      setUploadError("Provide a title and at least 10 characters of code.");
      return;
    }
    if (!apiClient.isConnected()) {
      setActiveSnippet({
        title: uploadTitle.trim(),
        language: uploadLang,
        content: normalized,
      });
      return;
    }
    try {
      const created = await developerService.createSnippet({
        title: uploadTitle.trim(),
        language: uploadLang,
        content: normalized,
      });
      setUploadTitle("");
      setUploadContent("");
      await loadSnippets();
      setActiveSnippet({
        title: created.title,
        language: created.language,
        content: created.content,
      });
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : "Failed saving code snippet.");
    }
  };

  if (activeSnippet) {
    return (
      <MiniTypingSessionRunner
        title={activeSnippet.title}
        subtitle={`Developer Mode • ${activeSnippet.language.toUpperCase()} • Smart Auto-Advance Enabled`}
        passage={activeSnippet.content}
        sessionMode="DEVELOPER_MODE"
        corpusType="CODE"
        smartAutoAdvance
        linesPerPage={20}
        syntaxTokens
        onExit={() => setActiveSnippet(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Developer Mode"
        subtitle="Programming syntax and symbol muscle memory drills with Smart Auto-Advance indentation across D7 language tracks."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {DEV_TRACKS.map((track) => {
          const matchingSnippets = snippets.filter((s) => s.language === track.languageKey);
          const launchCandidate = matchingSnippets[0]?.content ?? track.fallbackSnippet;
          return (
            <Card
              key={track.name}
              className="border border-border hover:border-primary/50 transition-all shadow-xs"
              data-testid={`dev-track-${track.id}`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-secondary/60 border border-border/60 shrink-0">
                      <VisualAssetBoundary assetName={`${track.name} Prism`} fallbackContent={<Code2 className="w-4 h-4" />}>
                        <Stylized3DEmblem
                          variant={track.emblem}
                          size={34}
                          label={`${track.name} 3D track emblem`}
                        />
                      </VisualAssetBoundary>
                    </div>
                    <div>
                      <CardTitle className="text-base">{track.name}</CardTitle>
                      <span className="text-[11px] font-mono text-muted-foreground">
                        {matchingSnippets.length > 0 ? `${matchingSnippets.length} Snippets` : "Starter Track"}
                      </span>
                    </div>
                  </div>
                </div>
                <CardDescription className="text-xs leading-relaxed pt-2">
                  {track.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="p-2 rounded bg-secondary/50 border border-border font-mono text-[11px] text-foreground flex items-center justify-between">
                  <span className="text-muted-foreground">Symbols:</span>
                  <span>{track.symbolFocus}</span>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  data-testid={`btn-launch-dev-${track.id}`}
                  onClick={() =>
                    setActiveSnippet({
                      title: `${track.name} Track`,
                      language: track.languageKey,
                      content: launchCandidate,
                    })
                  }
                >
                  <Play className="w-3.5 h-3.5 mr-1.5" />
                  Launch {track.name} Drill
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Custom Code Upload & Saved Snippets */}
      <Card className="border border-border">
        <CardHeader>
          <CardTitle className="text-base">Custom Code Snippet Library (1–20 Lines / Page)</CardTitle>
          <CardDescription className="text-xs">
            Import your own source file (`.ts`, `.java`, `.py`, `.rs`, `.sql`, `.json`) or paste formatted code for Smart Auto-Advance typing.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="Snippet title..."
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              className="flex-1 px-3 py-1.5 rounded-md border border-border bg-background text-xs"
            />
            <select
              aria-label="Snippet Language"
              value={uploadLang}
              onChange={(e) => setUploadLang(e.target.value)}
              className="px-2.5 py-1.5 rounded-md border border-border bg-background text-xs font-mono"
            >
              {DEV_TRACKS.map((t) => (
                <option key={t.languageKey} value={t.languageKey}>
                  {t.name}
                </option>
              ))}
            </select>
            <input
              ref={fileInputRef}
              type="file"
              accept=".ts,.tsx,.java,.py,.rs,.sql,.json,.txt"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFileUpload(file);
                e.target.value = "";
              }}
            />
            <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
              <Upload className="w-3.5 h-3.5 mr-1.5" />
              Import File
            </Button>
          </div>
          <textarea
            rows={4}
            placeholder="Paste formatted code here..."
            value={uploadContent}
            onChange={(e) => setUploadContent(e.target.value)}
            className="w-full px-3 py-2 rounded-md border border-border bg-background text-xs font-mono"
          />
          {uploadError && <p className="text-xs text-rose-500">{uploadError}</p>}
          <div className="flex justify-end">
            <Button size="sm" onClick={() => void handleSaveAndLaunchCustom()}>
              Save &amp; Practice Snippet
            </Button>
          </div>

          {snippets.filter((s) => !s.bundled).length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-border">
              {snippets
                .filter((s) => !s.bundled)
                .map((sn) => (
                  <div
                    key={sn.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-md bg-secondary/30 border border-border text-xs"
                  >
                    <div>
                      <span className="font-semibold">{sn.title}</span>{" "}
                      <span className="font-mono text-[10px] text-muted-foreground uppercase">
                        [{sn.language}]
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          setActiveSnippet({
                            title: sn.title,
                            language: sn.language,
                            content: sn.content,
                          })
                        }
                      >
                        Open
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete ${sn.title}`}
                        onClick={() =>
                          void developerService.deleteSnippet(sn.id).then(() => loadSnippets())
                        }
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

export default DeveloperMode;
