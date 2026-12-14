import { isTauriEnvironment } from "../../lib/window";
import { apiClient } from "./apiClient";
import type { TypingSessionSubmissionRequest } from "./types";

export type OutboxEntryKind = "typing_session" | "lesson_completion";

export interface OutboxEntry {
  entryId: string;
  kind: OutboxEntryKind;
  sessionId: string;
  lessonId?: string | null;
  timezone?: string | null;
  queuedAtMs: number;
  retryCount: number;
  payload: Record<string, unknown>;
}

export interface OutboxListResult {
  entries: OutboxEntry[];
  quarantinedCount: number;
}

export interface OutboxDrainReport {
  drainedCount: number;
  failedCount: number;
  remainingCount: number;
}

// Non-Tauri in-memory fallback for standalone browser dev / automated tests without Rust shell
const browserMemoryQueue: OutboxEntry[] = [];

export async function enqueueTypingSessionOutbox(
  sessionId: string,
  request: TypingSessionSubmissionRequest
): Promise<OutboxEntry | null> {
  const cleanPayload = { ...request } as unknown as Record<string, unknown>;
  if (isTauriEnvironment()) {
    const { invoke } = await import("@tauri-apps/api/core");
    return invoke<OutboxEntry>("outbox_enqueue", {
      request: {
        kind: "typing_session",
        sessionId,
        lessonId: null,
        timezone: null,
        payload: cleanPayload,
      },
    });
  }
  const existing = browserMemoryQueue.find(
    (e) => e.kind === "typing_session" && e.sessionId === sessionId
  );
  if (existing) {
    return existing;
  }
  const entry: OutboxEntry = {
    entryId: `${Date.now()}_${sessionId}`,
    kind: "typing_session",
    sessionId,
    lessonId: null,
    timezone: null,
    queuedAtMs: Date.now(),
    retryCount: 0,
    payload: cleanPayload,
  };
  browserMemoryQueue.push(entry);
  return entry;
}

export async function enqueueLessonCompletionOutbox(
  sessionId: string,
  lessonId: string,
  timezone: string,
  payload: Record<string, unknown>
): Promise<OutboxEntry | null> {
  if (isTauriEnvironment()) {
    const { invoke } = await import("@tauri-apps/api/core");
    return invoke<OutboxEntry>("outbox_enqueue", {
      request: {
        kind: "lesson_completion",
        sessionId,
        lessonId,
        timezone,
        payload,
      },
    });
  }
  const existing = browserMemoryQueue.find(
    (e) => e.kind === "lesson_completion" && e.sessionId === sessionId
  );
  if (existing) {
    return existing;
  }
  const entry: OutboxEntry = {
    entryId: `${Date.now()}_${sessionId}`,
    kind: "lesson_completion",
    sessionId,
    lessonId,
    timezone,
    queuedAtMs: Date.now(),
    retryCount: 0,
    payload,
  };
  browserMemoryQueue.push(entry);
  return entry;
}

export async function listOutboxEntries(): Promise<OutboxListResult> {
  if (isTauriEnvironment()) {
    const { invoke } = await import("@tauri-apps/api/core");
    return invoke<OutboxListResult>("outbox_list");
  }
  return { entries: [...browserMemoryQueue], quarantinedCount: 0 };
}

export async function ackOutboxEntry(entryId: string): Promise<boolean> {
  if (isTauriEnvironment()) {
    const { invoke } = await import("@tauri-apps/api/core");
    return invoke<boolean>("outbox_ack", { entryId });
  }
  const idx = browserMemoryQueue.findIndex((e) => e.entryId === entryId);
  if (idx >= 0) {
    browserMemoryQueue.splice(idx, 1);
    return true;
  }
  return false;
}

let activeDrainPromise: Promise<OutboxDrainReport> | null = null;

export async function drainOutbox(): Promise<OutboxDrainReport> {
  if (activeDrainPromise) {
    return activeDrainPromise;
  }
  activeDrainPromise = (async () => {
    if (!apiClient.isConnected()) {
      const pending = await listOutboxEntries();
      return { drainedCount: 0, failedCount: 0, remainingCount: pending.entries.length };
    }

    const listed = await listOutboxEntries();
    let drainedCount = 0;
    let failedCount = 0;

    for (const entry of listed.entries) {
      try {
        if (entry.kind === "typing_session") {
          await apiClient.post("/api/v1/sessions", entry.payload, { requiresAuth: true });
        } else if (entry.kind === "lesson_completion" && entry.lessonId) {
          const headers = entry.timezone ? { "X-Timezone": entry.timezone } : undefined;
          await apiClient.post(
            `/api/v1/learning/lessons/${encodeURIComponent(entry.lessonId)}/complete`,
            entry.payload,
            { requiresAuth: true, headers }
          );
        }
        await ackOutboxEntry(entry.entryId);
        drainedCount += 1;
      } catch (err: unknown) {
        const maybeStatus =
          typeof err === "object" && err !== null && "status" in err
            ? (err as { status?: number }).status
            : undefined;
        // 409 Conflict indicates an immutable already-reconciled or incompatible duplicate;
        // ack so queue head-of-line cannot wedge subsequent valid sessions.
        if (maybeStatus === 409 || maybeStatus === 400) {
          await ackOutboxEntry(entry.entryId);
          drainedCount += 1;
        } else {
          failedCount += 1;
          break;
        }
      }
    }

    const remaining = await listOutboxEntries();
    return {
      drainedCount,
      failedCount,
      remainingCount: remaining.entries.length,
    };
  })().finally(() => {
    activeDrainPromise = null;
  });

  return activeDrainPromise;
}

export function clearBrowserMemoryOutboxForTests(): void {
  browserMemoryQueue.length = 0;
}
