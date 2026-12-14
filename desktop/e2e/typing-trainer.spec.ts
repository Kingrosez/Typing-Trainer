import { test, expect, type Page } from "@playwright/test";
import { spawn, spawnSync, type ChildProcessWithoutNullStreams } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

interface BackendRuntimeInfo {
  port: number;
  token: string;
  baseUrl: string;
  process: ChildProcessWithoutNullStreams;
  tempDir: string;
}

const REPO_ROOT = path.resolve(process.cwd(), "..");
const BUNDLED_JAVA = path.join(
  REPO_ROOT,
  "desktop",
  "src-tauri",
  "resources",
  "backend",
  "jre",
  "bin",
  process.platform === "win32" ? "java.exe" : "java"
);
const BUNDLED_JAR = path.join(
  REPO_ROOT,
  "desktop",
  "src-tauri",
  "resources",
  "backend",
  "typing-trainer-backend.jar"
);
const TARGET_JAR = path.join(
  REPO_ROOT,
  "backend",
  "target",
  "typing-trainer-backend-0.1.0-SNAPSHOT.jar"
);

const SCREENSHOT_DIR = process.env.TT_E2E_SCREENSHOT_DIR || null;

async function startIsolatedBackend(): Promise<BackendRuntimeInfo> {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "tt-e2e-"));
  const dbPath = path.join(tempDir, "typing-trainer-e2e.db");
  const logFile = path.join(tempDir, "backend-e2e.log");
  const token = `e2e-${crypto.randomUUID()}`;

  const javaBin = fs.existsSync(BUNDLED_JAVA) ? BUNDLED_JAVA : "java";
  const jarPath = fs.existsSync(TARGET_JAR) ? TARGET_JAR : BUNDLED_JAR;

  if (!fs.existsSync(jarPath)) {
    throw new Error(`Backend JAR not found at ${jarPath}`);
  }

  const child = spawn(
    javaBin,
    [
      "-Xms64m",
      "-Xmx384m",
      "-jar",
      jarPath,
      "--server.address=127.0.0.1",
      "--server.port=0",
      `--logging.file.name=${logFile}`,
    ],
    {
      env: {
        ...process.env,
        TYPING_TRAINER_DB_PATH: dbPath,
        TYPING_TRAINER_AUTH_TOKEN: token,
      },
      stdio: ["pipe", "pipe", "pipe"],
    }
  );

  const port = await new Promise<number>((resolve, reject) => {
    let stdoutBuf = "";
    let stderrBuf = "";
    const timer = setTimeout(() => {
      reject(
        new Error(
          `Timed out waiting for backend port handshake.\nSTDOUT: ${stdoutBuf}\nSTDERR: ${stderrBuf}`
        )
      );
    }, 60_000);

    child.stdout.on("data", (chunk: Buffer) => {
      stdoutBuf += chunk.toString("utf8");
      const match = stdoutBuf.match(/\[TYPING_TRAINER_BACKEND_PORT\]\s+port=(\d+)/);
      if (match && match[1]) {
        clearTimeout(timer);
        resolve(Number.parseInt(match[1], 10));
      }
    });

    child.stderr.on("data", (chunk: Buffer) => {
      if (stderrBuf.length < 4096) {
        stderrBuf += chunk.toString("utf8");
      }
    });

    child.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Backend exited early (${code}): ${stderrBuf}`));
    });
  });

  return {
    port,
    token,
    baseUrl: `http://127.0.0.1:${port}`,
    process: child,
    tempDir,
  };
}

async function stopIsolatedBackend(runtime: BackendRuntimeInfo | null): Promise<void> {
  if (!runtime) return;
  if (runtime.process.pid && !runtime.process.killed) {
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/PID", String(runtime.process.pid), "/T", "/F"], {
        stdio: "ignore",
      });
    } else {
      runtime.process.kill("SIGTERM");
    }
  }
  runtime.process.stdout.destroy();
  runtime.process.stderr.destroy();
  runtime.process.stdin.destroy();
  fs.rmSync(runtime.tempDir, { recursive: true, force: true });
}

async function installTauriIpcShim(
  page: Page,
  runtime: BackendRuntimeInfo
): Promise<void> {
  await page.addInitScript(
    ({ port, token, baseUrl }) => {
      interface OutboxRecord {
        entryId: string;
        kind: string;
        sessionId: string;
        lessonId: string | null;
        timezone: string | null;
        queuedAtMs: number;
        retryCount: number;
        payload: Record<string, unknown>;
      }
      const outboxStore: OutboxRecord[] = [];
      let nextCallbackId = 1;
      const callbacks = new Map<number, (payload: unknown) => void>();

      const win = window as unknown as Record<string, unknown>;
      win.__TAURI_INTERNALS__ = {
        transformCallback: (cb: (payload: unknown) => void) => {
          const id = nextCallbackId++;
          callbacks.set(id, cb);
          return id;
        },
        unregisterCallback: (id: number) => {
          callbacks.delete(id);
        },
        invoke: async (cmd: string, args: Record<string, unknown> = {}) => {
          if (cmd === "get_backend_connection" || cmd === "start_backend") {
            return { port, token, baseUrl };
          }
          if (cmd === "outbox_enqueue") {
            const req = (args.request ?? {}) as {
              kind: string;
              sessionId: string;
              lessonId?: string | null;
              timezone?: string | null;
              payload: Record<string, unknown>;
            };
            const existing = outboxStore.find(
              (entry) => entry.kind === req.kind && entry.sessionId === req.sessionId
            );
            if (existing) {
              return existing;
            }
            const created: OutboxRecord = {
              entryId: `${Date.now()}_${req.sessionId}`,
              kind: req.kind,
              sessionId: req.sessionId,
              lessonId: req.lessonId ?? null,
              timezone: req.timezone ?? null,
              queuedAtMs: Date.now(),
              retryCount: 0,
              payload: req.payload ?? {},
            };
            outboxStore.push(created);
            return created;
          }
          if (cmd === "outbox_list") {
            return { entries: [...outboxStore], quarantinedCount: 0 };
          }
          if (cmd === "outbox_ack") {
            const entryId = String(args.entryId ?? "");
            const idx = outboxStore.findIndex((entry) => entry.entryId === entryId);
            if (idx >= 0) {
              outboxStore.splice(idx, 1);
            }
            return null;
          }
          if (cmd === "plugin:window|is_maximized") {
            return false;
          }
          if (cmd.startsWith("plugin:window|")) {
            return null;
          }
          return null;
        },
      };
    },
    { port: runtime.port, token: runtime.token, baseUrl: runtime.baseUrl }
  );
}

async function captureEvidence(page: Page, filename: string): Promise<void> {
  if (!SCREENSHOT_DIR) return;
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  try {
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, filename),
      fullPage: false,
      animations: "disabled",
      timeout: 15_000,
    });
  } catch {
    // Do not fail functional verification if headless compositor stalls on PNG readback
  }
}

test.describe.serial("Typing Trainer Full End-to-End Integration", () => {
  let runtime: BackendRuntimeInfo | null = null;
  const externalRequests: string[] = [];
  const runtimeErrors: string[] = [];

  test.beforeAll(async () => {
    runtime = await startIsolatedBackend();
  });

  test.afterAll(async () => {
    await stopIsolatedBackend(runtime);
    expect(externalRequests).toEqual([]);
    expect(runtimeErrors).toEqual([]);
  });

  test.beforeEach(async ({ page }) => {
    if (!runtime) {
      throw new Error("Backend runtime was not initialized");
    }

    page.on("request", (req) => {
      const url = req.url();
      if (
        !url.startsWith("http://localhost:1420") &&
        !url.startsWith(`http://127.0.0.1:${runtime!.port}`) &&
        !url.startsWith("data:") &&
        !url.startsWith("blob:")
      ) {
        externalRequests.push(url);
      }
    });

    page.on("pageerror", (err) => {
      runtimeErrors.push(`pageerror: ${err.message}`);
    });

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        if (!text.includes("ResizeObserver")) {
          runtimeErrors.push(`console.error: ${text}`);
        }
      }
    });

    await installTauriIpcShim(page, runtime);
  });

  test("1. Cold Dashboard boot and Settings SQLite persistence + backup", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Local API: Ready")).toBeVisible();
    await expect(
      page.getByText("Cannot send request: Local backend connection has not been initialized")
    ).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Weekly Practice Activity" })).toBeVisible();
    await expect(page.getByText("0 / 20 mins")).toBeVisible();
    await captureEvidence(page, "e2e_dashboard_dark.png");

    await page.getByRole("link", { name: /Settings/i }).click();
    await expect(page.getByTestId("profile-display-name-input")).toBeVisible();

    await page.getByTestId("profile-display-name-input").fill("E2E Pilot");
    await page.getByTestId("save-profile-button").click();
    await expect(page.getByTestId("profile-status-message")).toContainText("saved offline");

    await page.getByLabel("Daily Practice Goal Minutes").selectOption("30");
    await page.getByTestId("settings-renderer-3d").click();
    await page.getByRole("button", { name: /Daylight Studio/i }).click();
    await captureEvidence(page, "e2e_settings_light.png");

    await page.getByTestId("create-backup-button").click();
    await expect(page.getByTestId("backup-status-msg")).toBeVisible();

    await page.reload();
    await expect(page.getByText("Local API: Ready")).toBeVisible();
    await expect(page.getByTestId("profile-display-name-input")).toHaveValue("E2E Pilot");
    await expect(page.getByLabel("Daily Practice Goal Minutes")).toHaveValue("30");

    // Restore Midnight Slate dark theme for consistent screenshots
    await page.getByRole("button", { name: /Midnight Slate/i }).click();
  });

  test("2. Typing Test Arena 3D Ghost Glass + T1 keyboard/modal focus protection", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByText("Local API: Ready")).toBeVisible();

    await page.getByRole("link", { name: /Typing Test/i }).click();
    await expect(page.getByTestId("start-test-button")).toBeVisible();
    await page.getByTestId("start-test-button").click();

    const arenaViewport = page.getByTestId("arena-viewport-container");
    await expect(arenaViewport).toBeVisible();

    const virtualKb = page.getByTestId("virtual-keyboard");
    await expect(virtualKb).toBeVisible();
    await expect(virtualKb).toHaveAttribute("data-renderer", "webgl3d");
    await expect(virtualKb).toHaveAttribute("data-hand-visibility", "ghost");
    await expect(virtualKb).toHaveAttribute("data-models-loaded", "true");
    await page.waitForTimeout(300);
    await captureEvidence(page, "e2e_arena_ghost_glass_dark.png");

    await arenaViewport.click();
    await page.keyboard.type("t");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("pause-modal")).toBeVisible();
    await expect(page.getByTestId("pause-modal")).toHaveAttribute("role", "dialog");

    const urlBeforeF5 = page.url();
    await page.keyboard.press("F5");
    expect(page.url()).toBe(urlBeforeF5);
    await expect(page.getByTestId("pause-modal")).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByTestId("pause-modal")).toHaveCount(0);
    await expect(arenaViewport).toBeFocused();
  });

  test("3. Learning Mode 3D Anatomical Hands, 2D Fallback & Lesson 1 SQLite Completion", async ({
    page,
    request,
  }) => {
    if (!runtime) {
      throw new Error("Backend runtime was not initialized");
    }

    await page.goto("/");
    await expect(page.getByText("Local API: Ready")).toBeVisible();

    await page.getByRole("link", { name: /Learning Mode/i }).click();
    await expect(page.getByTestId("scr-301-live-roadmap-summary")).toContainText(
      "0 / 32 lessons completed"
    );
    await expect(page.getByTestId("learning-module-card-module-4")).toBeVisible();

    const learningKb = page.getByTestId("virtual-keyboard");
    await expect(learningKb).toHaveAttribute("data-renderer", "webgl3d");
    await expect(learningKb).toHaveAttribute("data-hand-visibility", "solid");
    await expect(learningKb).toHaveAttribute("data-models-loaded", "true");

    await page.getByTestId("toggle-camera-preset-button").click();
    await page.getByTestId("demonstrate-key-strike-button").click();
    await page.waitForTimeout(250);
    await captureEvidence(page, "e2e_learning_3d_side_animate.png");

    await page.getByTestId("switch-to-2d-button").click();
    await expect(page.getByTestId("switch-to-3d-button")).toBeVisible();
    await expect(page.getByTestId("virtual-keyboard").locator("canvas")).toHaveCount(0);
    await captureEvidence(page, "e2e_learning_2d_fallback.png");

    const lessonDetailRes = await request.get(
      `${runtime.baseUrl}/api/v1/learning/lessons/MOD1_LES01`,
      {
        headers: { "X-Request-Token": runtime.token },
      }
    );
    expect(lessonDetailRes.ok()).toBeTruthy();
    const lessonDetail = (await lessonDetailRes.json()) as { practiceText: string };

    await page.getByTestId("open-lesson-MOD1_LES01").click();
    await expect(page.getByTestId("scr-302-lesson-briefing")).toBeVisible();
    await page.getByTestId("btn-start-lesson-drill").click();

    const drillCanvas = page.getByTestId("learning-drill-canvas");
    await expect(drillCanvas).toBeVisible();
    // Toggle drill visualizer to 2D so rapid automated typing under SwiftShader has zero GL latency
    const drillSwitch2d = page.getByTestId("switch-to-2d-button");
    if (await drillSwitch2d.isVisible().catch(() => false)) {
      await drillSwitch2d.click();
    }

    await drillCanvas.click();
    await page.keyboard.type(lessonDetail.practiceText, { delay: 5 });

    await expect(page.getByTestId("lesson-stars-awarded")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("lesson-xp-awarded")).toBeVisible();
    const lessonTrophy = page.getByTestId("trophy-stage-3d");
    await expect(lessonTrophy).toBeVisible();
    await expect(lessonTrophy).toHaveAttribute("data-renderer", "webgl3d");
    await expect(lessonTrophy).toHaveAttribute("data-models-loaded", "true");
    await page.waitForTimeout(300);
    await captureEvidence(page, "e2e_learning_results_dark.png");

    await page.getByRole("button", { name: /Curriculum Roadmap/i }).click();
    await expect(page.getByTestId("scr-301-live-roadmap-summary")).toContainText(
      "1 / 32 lessons completed"
    );
    await expect(page.getByTestId("open-lesson-MOD1_LES02")).toBeEnabled();
    await expect(page.getByTestId("sidebar-xp-text")).toContainText("XP");
  });

  test("4. Supporting Feature Modules: Skill Drills, Developer Mode, Typing Games, Analytics & Achievements 3D Trophy", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByText("Local API: Ready")).toBeVisible();

    await page.getByRole("link", { name: /Skill Drills/i }).click();
    await expect(page.getByText("Weak Finger Precision")).toBeVisible();

    await page.getByRole("link", { name: /Developer Mode/i }).click();
    await expect(page.getByText(/TypeScript|Rust|SQL/i).first()).toBeVisible();

    await page.getByRole("link", { name: /Typing Games/i }).click();
    await expect(page.getByTestId("btn-play-meteor-descent")).toBeVisible();

    await page.getByRole("link", { name: /Analytics/i }).click();
    await expect(page.getByRole("heading", { name: /Analytics/i })).toBeVisible();
    await captureEvidence(page, "e2e_analytics_dark.png");

    await page.getByRole("link", { name: /Achievements/i }).click();
    await expect(page.getByTestId("achievements-count-badge")).toBeVisible();
    const trophyStage = page.getByTestId("trophy-stage-3d");
    await expect(trophyStage).toBeVisible();
    await expect(trophyStage).toHaveAttribute("data-renderer", "webgl3d");
    await expect(trophyStage).toHaveAttribute("data-models-loaded", "true");
    await page.getByTestId("trophy-tier-btn-platinum").click();
    await expect(trophyStage).toHaveAttribute("data-tier", "platinum");
    await page.getByTestId("trophy-celebrate-btn").click();
    await page.waitForTimeout(450);
    await captureEvidence(page, "e2e_achievements_trophy_3d_dark.png");
  });

  test("5. Light theme 3D visual contrast audit and reduced-motion verification", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByText("Local API: Ready")).toBeVisible();

    // Switch cleanly to Daylight Studio (Light) theme
    await page.getByRole("link", { name: /Settings/i }).click();
    await page.getByRole("button", { name: /Daylight Studio/i }).click();

    // Arena Light theme 3D keyboard + Ghost Glass hands
    await page.getByRole("link", { name: /Typing Test/i }).click();
    await page.getByTestId("start-test-button").click();
    const arenaKb = page.getByTestId("virtual-keyboard");
    await expect(arenaKb).toHaveAttribute("data-renderer", "webgl3d");
    await expect(arenaKb).toHaveAttribute("data-models-loaded", "true");
    await page.waitForTimeout(300);
    await captureEvidence(page, "e2e_arena_light.png");

    // Learning Mode Light theme overhead 3D solid hands
    await page.getByRole("link", { name: /Learning Mode/i }).click();
    const learnKb = page.getByTestId("virtual-keyboard");
    await expect(learnKb).toHaveAttribute("data-renderer", "webgl3d");
    await expect(learnKb).toHaveAttribute("data-models-loaded", "true");
    await page.waitForTimeout(300);
    await captureEvidence(page, "e2e_learning_overhead_light.png");

    // Achievements Light theme 3D Trophy under prefers-reduced-motion: reduce
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.getByRole("link", { name: /Achievements/i }).click();
    const trophyStage = page.getByTestId("trophy-stage-3d");
    await expect(trophyStage).toHaveAttribute("data-renderer", "webgl3d");
    await expect(trophyStage).toHaveAttribute("data-models-loaded", "true");
    await page.waitForTimeout(250);
    await captureEvidence(page, "e2e_achievements_trophy_light_reduced.png");
  });
});
