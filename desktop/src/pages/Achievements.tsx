import { useEffect, useState } from "react";
import { PageHeader } from "../components/layout/PageHeader";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../components/ui/card";
import { Stylized3DEmblem, VisualAssetBoundary, type EmblemVariant } from "../components/visuals";
import { TrophyStage3D, TROPHY_TIER_PALETTES, type TrophyTier } from "../components/visuals/3d";
import { Button } from "../components/ui/button";
import { achievementsService, type AchievementDto } from "../services/api/featureServices";
import { apiClient } from "../services/api/apiClient";
import { useOptionalBackendHealth } from "../hooks/backendHealthContext";
import { CheckCircle2, Lock, Sparkles } from "lucide-react";

interface AchievementVisualItem {
  backendId: string;
  title: string;
  description: string;
  emblem: EmblemVariant;
  tier: string;
  fallbackProgress: string;
}

const SHOWCASE_TIERS: ReadonlyArray<AchievementVisualItem> = [
  {
    backendId: "first-session",
    title: "First Keystroke",
    description: "Complete your first test in Typing Arena",
    emblem: "trophy-bronze",
    tier: "Bronze",
    fallbackProgress: "0/1",
  },
  {
    backendId: "accuracy-ace",
    title: "Clean Run",
    description: "Achieve >= 98% accuracy on a session (>= 50 characters)",
    emblem: "trophy-silver",
    tier: "Silver",
    fallbackProgress: "0/1",
  },
  {
    backendId: "speed-80",
    title: "Speed Demon",
    description: "Surpass 80 WPM with at least 95% accuracy",
    emblem: "trophy-gold",
    tier: "Gold",
    fallbackProgress: "0/80 WPM",
  },
  {
    backendId: "streak-7",
    title: "Consistent Habit",
    description: "Maintain an active 7-day typing practice streak",
    emblem: "trophy-streak",
    tier: "Streak",
    fallbackProgress: "0/7 Days",
  },
  {
    backendId: "developer-architect",
    title: "Syntax Master",
    description: "Complete Developer Mode programming syntax drills",
    emblem: "trophy-specialist",
    tier: "Specialist",
    fallbackProgress: "0/3",
  },
  {
    backendId: "certified-typist",
    title: "Century & Grand Certification",
    description: "Complete the Module 4 Grand Capstone or reach top tiers",
    emblem: "trophy-platinum",
    tier: "Platinum",
    fallbackProgress: "Capstone",
  },
];

export function Achievements() {
  const backendHealth = useOptionalBackendHealth();
  const [liveItems, setLiveItems] = useState<AchievementDto[]>([]);
  const [unlockedSummary, setUnlockedSummary] = useState<{ unlocked: number; total: number } | null>(
    null
  );
  const [selectedTier, setSelectedTier] = useState<TrophyTier>("gold");
  const [celebrateKey, setCelebrateKey] = useState(0);

  useEffect(() => {
    if (!apiClient.isConnected() && backendHealth?.state !== "Online") {
      return;
    }
    if (!apiClient.isConnected()) {
      return;
    }
    let active = true;
    void achievementsService
      .listAchievements()
      .then((res) => {
        if (!active) return;
        setLiveItems(res.items ?? []);
        setUnlockedSummary({ unlocked: res.unlockedCount, total: res.totalCount });
      })
      .catch(() => {
        // Retain static tier showcase gracefully if API unavailable
      });
    return () => {
      active = false;
    };
  }, [backendHealth?.state]);

  const byId = new Map(liveItems.map((i) => [i.id, i]));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Achievements & Trophies"
        subtitle="Badges, streak milestones, and progression accolades evaluated deterministically on your local database."
        actions={
          <div className="flex items-center gap-3">
            {unlockedSummary && (
              <span
                className="text-xs font-mono font-semibold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                data-testid="achievements-count-badge"
              >
                {unlockedSummary.unlocked} / {unlockedSummary.total} Unlocked
              </span>
            )}
            <VisualAssetBoundary assetName="Mastery Trophy Header" fallbackContent={null}>
              <Stylized3DEmblem variant="trophy-platinum" size={40} unlocked />
            </VisualAssetBoundary>
          </div>
        }
      />

      {/* Interactive 3D Mastery Trophy Showcase (Blender glTF + PBR + CelebrateBounce clip) */}
      <Card className="border border-border bg-gradient-to-br from-card via-card to-secondary/35 shadow-sm overflow-hidden">
        <CardContent className="p-5 flex flex-col md:flex-row items-center gap-6">
          <div className="shrink-0 rounded-2xl border border-border/70 bg-secondary/40 p-2 shadow-inner">
            <TrophyStage3D
              tier={selectedTier}
              celebrateKey={celebrateKey}
              sizeClassName="w-44 h-44"
              fallbackSize={96}
              label={`${TROPHY_TIER_PALETTES[selectedTier].label} 3D Mastery Trophy`}
            />
          </div>
          <div className="flex-1 space-y-3 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                3D Trophy Viewer • Offline GLB
              </span>
              <span className="text-[11px] font-mono text-muted-foreground">
                Tier: {TROPHY_TIER_PALETTES[selectedTier].label}
              </span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">Mastery Trophy Collection</h2>
              <p className="text-xs text-muted-foreground mt-0.5 max-w-xl">
                Inspect your stylized metallic trophy tiers rendered locally via Three.js PBR with embedded turntable and celebration animation clips. All milestone unlocks remain authoritatively computed in SQLite.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5">
              {(["bronze", "silver", "gold", "streak", "specialist", "platinum"] as TrophyTier[]).map(
                (tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => {
                      setSelectedTier(tier);
                      setCelebrateKey((k) => k + 1);
                    }}
                    data-testid={`trophy-tier-btn-${tier}`}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                      selectedTier === tier
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-secondary/60 text-foreground border-border hover:border-primary/40"
                    }`}
                  >
                    {TROPHY_TIER_PALETTES[tier].label}
                  </button>
                )
              )}
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setCelebrateKey((k) => k + 1)}
                data-testid="trophy-celebrate-btn"
                className="ml-1"
              >
                <Sparkles className="w-3.5 h-3.5 mr-1 text-amber-500" />
                Celebrate
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {SHOWCASE_TIERS.map((ach) => {
          const live = byId.get(ach.backendId);
          const isUnlocked = live?.unlocked ?? false;
          const progressText = isUnlocked ? "Unlocked" : ach.fallbackProgress;

          return (
            <Card
              key={ach.title}
              className={`border transition-all ${
                isUnlocked
                  ? "border-amber-500/40 bg-amber-500/5 shadow-xs"
                  : "border-border/70 bg-card/70 opacity-90"
              }`}
              data-testid={`achievement-card-${ach.tier.toLowerCase()}`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                      isUnlocked
                        ? "bg-amber-500/20 text-amber-600 dark:text-amber-400"
                        : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    {ach.tier}
                  </span>
                  <span className="text-[11px] font-mono text-muted-foreground">{progressText}</span>
                </div>
                <div className="flex items-center space-x-3 pt-2">
                  <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-secondary/50 border border-border/60 shrink-0">
                    <VisualAssetBoundary assetName={`${ach.tier} Trophy`} fallbackContent={null}>
                      <Stylized3DEmblem
                        variant={ach.emblem}
                        size={38}
                        unlocked={isUnlocked}
                        label={`${ach.title} (${ach.tier} tier)`}
                      />
                    </VisualAssetBoundary>
                  </div>
                  <div>
                    <CardTitle className="text-sm">{ach.title}</CardTitle>
                    <CardDescription className="text-xs">{ach.description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isUnlocked ? "bg-amber-500 w-full" : "bg-muted-foreground/30 w-0"
                    }`}
                  />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Complete Backend-Evaluated Milestone Catalog */}
      {liveItems.length > 0 && (
        <Card className="border border-border" data-testid="achievements-live-catalog">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">All Persisted Milestones</CardTitle>
            <CardDescription className="text-xs">
              Authoritatively unlocked by backend SQLite business rules
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {liveItems.map((item) => (
              <div
                key={item.id}
                className={`p-3 rounded-lg border flex items-center justify-between gap-2 text-xs ${
                  item.unlocked
                    ? "border-emerald-500/30 bg-emerald-500/5"
                    : "border-border bg-secondary/20 opacity-80"
                }`}
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-foreground">{item.title}</div>
                  <div className="text-[11px] text-muted-foreground">{item.description}</div>
                </div>
                {item.unlocked ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-muted-foreground shrink-0" />
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default Achievements;
