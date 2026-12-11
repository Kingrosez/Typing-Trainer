import { useEffect, useState } from "react";
import { PageHeader } from "../components/layout/PageHeader";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { useTheme } from "../app/providers/ThemeProvider";
import { useShellStore } from "../store/useShellStore";
import { useOptionalBackendHealth } from "../hooks/backendHealthContext";
import {
  profileService,
  settingsService,
  type DatabaseBackupResponse,
} from "../services/api/featureServices";
import { apiClient } from "../services/api/apiClient";
import {
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Keyboard,
  ShieldCheck,
  Check,
  Box,
  User,
  Database,
  RefreshCw,
} from "lucide-react";

export function Settings() {
  const { theme, setTheme } = useTheme();
  const backendHealth = useOptionalBackendHealth();
  const backendState = backendHealth?.state ?? "Offline";
  const {
    mechanicalSoundEnabled,
    keyboardLayout,
    visualRendererMode,
    dailyPracticeGoalMinutes,
    defaultTestDurationSeconds,
    persistSettings,
    hydrateFromBackend,
  } = useShellStore();

  const [displayName, setDisplayName] = useState("Typist");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileStatus, setProfileStatus] = useState<string | null>(null);
  const [settingsStatus, setSettingsStatus] = useState<string | null>(null);
  const [backups, setBackups] = useState<DatabaseBackupResponse[]>([]);
  const [backupCreating, setBackupCreating] = useState(false);
  const [backupStatus, setBackupStatus] = useState<string | null>(null);

  useEffect(() => {
    if (backendState !== "Online" || !apiClient.isConnected()) {
      return;
    }
    let active = true;
    void Promise.all([
      profileService.getProfile().catch(() => null),
      settingsService.listBackups().catch(() => []),
    ]).then(([profile, backupList]) => {
      if (!active) return;
      if (profile?.displayName) {
        setDisplayName(profile.displayName);
      }
      if (Array.isArray(backupList)) {
        setBackups(backupList);
      }
    });
    return () => {
      active = false;
    };
  }, [backendState]);

  const handleSaveProfile = async () => {
    const trimmed = displayName.trim();
    if (!trimmed) {
      setProfileStatus("Display name cannot be blank.");
      return;
    }
    if (!apiClient.isConnected()) {
      setProfileStatus("Local backend is offline.");
      return;
    }
    setProfileSaving(true);
    setProfileStatus(null);
    try {
      const updated = await profileService.updateProfile(trimmed);
      setDisplayName(updated.displayName);
      await hydrateFromBackend();
      setProfileStatus("Profile updated and saved offline.");
    } catch (err: unknown) {
      setProfileStatus(err instanceof Error ? err.message : "Failed saving profile.");
    } finally {
      setProfileSaving(false);
    }
  };

  const applyAndSaveSettings = async (patch: Parameters<typeof persistSettings>[0]) => {
    await persistSettings(patch);
    setSettingsStatus("Preferences saved to local SQLite.");
  };

  const handleCreateBackup = async () => {
    if (!apiClient.isConnected()) {
      setBackupStatus("Start local backend to create a SQLite backup.");
      return;
    }
    setBackupCreating(true);
    setBackupStatus(null);
    try {
      const created = await settingsService.createBackup();
      const updatedList = await settingsService.listBackups();
      setBackups(updatedList);
      setBackupStatus(`Created backup ${created.fileName} (${Math.round(created.sizeBytes / 1024)} KB).`);
    } catch (err: unknown) {
      setBackupStatus(err instanceof Error ? err.message : "Failed creating backup.");
    } finally {
      setBackupCreating(false);
    }
  };

  const layouts = [
    { id: "QWERTY • US", label: "QWERTY (US Standard)" },
    { id: "QWERTY • UK", label: "QWERTY (UK Extended)" },
    { id: "Dvorak", label: "Dvorak (Simplified)" },
    { id: "Colemak", label: "Colemak" },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Settings"
        subtitle="Manage profile, appearance, acoustics, keyboard layouts, SQLite backups, and desktop behavior."
      />

      {settingsStatus && (
        <div
          className="px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-600 dark:text-emerald-400"
          data-testid="settings-save-status"
        >
          {settingsStatus}
        </div>
      )}

      <div className="space-y-4">
        {/* Local Profile Name */}
        <Card className="border border-border">
          <CardHeader>
            <CardTitle className="text-base flex items-center space-x-2">
              <User className="w-4 h-4 text-primary" />
              <span>Local Typist Profile</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Customize your local profile display name stored offline in SQLite.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                maxLength={50}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                aria-label="Profile Display Name"
                data-testid="profile-display-name-input"
                className="flex-1 px-3 py-2 rounded-lg border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <Button
                type="button"
                size="sm"
                disabled={profileSaving}
                onClick={() => void handleSaveProfile()}
                data-testid="save-profile-button"
              >
                {profileSaving ? "Saving..." : "Save Profile"}
              </Button>
            </div>
            {profileStatus && (
              <p className="text-xs text-muted-foreground" data-testid="profile-status-message">
                {profileStatus}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Appearance & Themes */}
        <Card className="border border-border">
          <CardHeader>
            <CardTitle className="text-base flex items-center space-x-2">
              <Sun className="w-4 h-4 text-primary" />
              <span>Appearance &amp; Color Theme</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Select your preferred visual aesthetic conforming to D2 Design System contrast standards.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setTheme("dark");
                  void applyAndSaveSettings({ theme: "dark" });
                }}
                className={`flex items-center justify-between p-3.5 rounded-lg border text-left transition-all ${
                  theme === "dark"
                    ? "border-primary bg-primary/10 shadow-xs ring-1 ring-primary"
                    : "border-border hover:bg-secondary/60"
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#0B0F19] text-[#F8FAFC] border border-[#1E293B]">
                    <Moon className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-foreground">Midnight Slate (Dark)</div>
                    <div className="text-[11px] text-muted-foreground">High contrast dark canvas (#0B0F19)</div>
                  </div>
                </div>
                {theme === "dark" && <Check className="w-4 h-4 text-primary shrink-0" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setTheme("light");
                  void applyAndSaveSettings({ theme: "light" });
                }}
                className={`flex items-center justify-between p-3.5 rounded-lg border text-left transition-all ${
                  theme === "light"
                    ? "border-primary bg-primary/10 shadow-xs ring-1 ring-primary"
                    : "border-border hover:bg-secondary/60"
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#F8FAFC] text-[#0F172A] border border-[#E2E8F0]">
                    <Sun className="w-4 h-4 text-amber-500" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-foreground">Daylight Studio (Light)</div>
                    <div className="text-[11px] text-muted-foreground">Crisp daylight canvas (#F8FAFC)</div>
                  </div>
                </div>
                {theme === "light" && <Check className="w-4 h-4 text-primary shrink-0" />}
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Audio Simulation & Default Practice Targets */}
        <Card className="border border-border">
          <CardHeader>
            <CardTitle className="text-base flex items-center space-x-2">
              <Volume2 className="w-4 h-4 text-primary" />
              <span>Audio Feedback &amp; Practice Preferences</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Offline procedural Web Audio click synthesis (muted by default) and persisted training goals.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 border border-border">
              <div className="flex items-center space-x-3">
                {mechanicalSoundEnabled ? (
                  <Volume2 className="w-5 h-5 text-primary" />
                ) : (
                  <VolumeX className="w-5 h-5 text-muted-foreground" />
                )}
                <div>
                  <div className="text-xs font-semibold text-foreground">
                    Mechanical Key Sound
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Local Web Audio tactile feedback per keypress
                  </div>
                </div>
              </div>
              <Button
                variant={mechanicalSoundEnabled ? "default" : "outline"}
                size="sm"
                data-testid="toggle-mechanical-sound"
                onClick={() => void applyAndSaveSettings({ soundEnabled: !mechanicalSoundEnabled })}
              >
                {mechanicalSoundEnabled ? "Enabled" : "Muted"}
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-secondary/40 border border-border flex items-center justify-between">
                <span className="text-xs font-medium text-foreground">Daily Practice Goal (min)</span>
                <select
                  aria-label="Daily Practice Goal Minutes"
                  value={dailyPracticeGoalMinutes}
                  onChange={(e) =>
                    void applyAndSaveSettings({ dailyPracticeGoalMinutes: Number(e.target.value) })
                  }
                  className="px-2 py-1 rounded border border-border bg-background text-xs font-mono"
                >
                  {[10, 15, 20, 30, 45, 60].map((m) => (
                    <option key={m} value={m}>
                      {m} min
                    </option>
                  ))}
                </select>
              </div>
              <div className="p-3 rounded-lg bg-secondary/40 border border-border flex items-center justify-between">
                <span className="text-xs font-medium text-foreground">Default Test Duration</span>
                <select
                  aria-label="Default Test Duration"
                  value={defaultTestDurationSeconds}
                  onChange={(e) =>
                    void applyAndSaveSettings({ defaultTestDurationSeconds: Number(e.target.value) })
                  }
                  className="px-2 py-1 rounded border border-border bg-background text-xs font-mono"
                >
                  {[15, 30, 60, 120].map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}s
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Keyboard Layout */}
        <Card className="border border-border">
          <CardHeader>
            <CardTitle className="text-base flex items-center space-x-2">
              <Keyboard className="w-4 h-4 text-primary" />
              <span>Keyboard Layout &amp; Biometrics</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Select your keyboard arrangement for visual keys and finger guidance zones.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {layouts.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => void applyAndSaveSettings({ keyboardLayout: l.id })}
                  className={`flex items-center justify-between p-2.5 rounded-lg border text-xs font-medium transition-all ${
                    keyboardLayout === l.id
                      ? "border-primary bg-primary/10 text-primary ring-1 ring-primary"
                      : "border-border hover:bg-secondary/60 text-foreground"
                  }`}
                >
                  <span>{l.label}</span>
                  {keyboardLayout === l.id && <Check className="w-3.5 h-3.5 text-primary" />}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Interactive 3D Visual Engine */}
        <Card className="border border-border">
          <CardHeader>
            <CardTitle className="text-base flex items-center space-x-2">
              <Box className="w-4 h-4 text-primary" />
              <span>3D Keyboard &amp; Anatomical Hand Stage</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Configure real-time WebGL 2 3D GLB rendering or engage the lightweight 2D schematic fallback.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  { id: "auto", label: "Automatic (WebGL 2 Hardware)" },
                  { id: "3d", label: "Force 3D Stage" },
                  { id: "2d", label: "2D Schematic Fallback" },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => void applyAndSaveSettings({ visualRendererMode: option.id })}
                  data-testid={`settings-renderer-${option.id}`}
                  className={`flex items-center justify-between p-2.5 rounded-lg border text-xs font-medium transition-all ${
                    visualRendererMode === option.id
                      ? "border-primary bg-primary/10 text-primary ring-1 ring-primary"
                      : "border-border hover:bg-secondary/60 text-foreground"
                  }`}
                >
                  <span>{option.label}</span>
                  {visualRendererMode === option.id && (
                    <Check className="w-3.5 h-3.5 text-primary shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Local Database Rotating Backups */}
        <Card className="border border-border">
          <CardHeader>
            <CardTitle className="text-base flex items-center space-x-2">
              <Database className="w-4 h-4 text-primary" />
              <span>Local SQLite Backups</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Create consistent snapshot backups using SQLite VACUUM INTO inside your local app data folder (retaining the newest 5 snapshots).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                {backups.length} backup snapshot{backups.length === 1 ? "" : "s"} stored locally
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={backupCreating}
                onClick={() => void handleCreateBackup()}
                data-testid="create-backup-button"
              >
                <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${backupCreating ? "animate-spin" : ""}`} />
                {backupCreating ? "Creating Backup..." : "Create Local Backup"}
              </Button>
            </div>
            {backupStatus && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400" data-testid="backup-status-msg">
                {backupStatus}
              </p>
            )}
            {backups.length > 0 && (
              <ul className="space-y-1 text-[11px] font-mono text-muted-foreground border-t border-border pt-2">
                {backups.map((b) => (
                  <li key={b.fileName} className="flex items-center justify-between">
                    <span>{b.fileName}</span>
                    <span>{Math.max(1, Math.round(b.sizeBytes / 1024))} KB</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Desktop System & Security */}
        <Card className="border border-border">
          <CardHeader>
            <CardTitle className="text-base flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Security &amp; Offline Baseline</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Typing Trainer runs 100% locally on your machine with zero external tracking.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
            <div className="flex items-center justify-between py-1 border-b border-border/50">
              <span className="font-medium text-foreground">Desktop Architecture</span>
              <span className="font-mono text-[11px]">Tauri 2 + Rust + React 19</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-border/50">
              <span className="font-medium text-foreground">Persistence</span>
              <span className="font-mono text-[11px]">Local SQLite (%LOCALAPPDATA%\TypingTrainer)</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-border/50">
              <span className="font-medium text-foreground">External Telemetry / LLMs</span>
              <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                Strictly Disabled (0 Remote Calls)
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="font-medium text-foreground">Keystroke Processing</span>
              <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                In-Memory (0 HTTP Overhead)
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default Settings;
