import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { useBackendHealth } from "../useBackendHealth";
import { apiClient } from "../../services/api/apiClient";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

describe("useBackendHealth", () => {
  const mockedInvoke = vi.mocked(invoke);

  beforeEach(() => {
    vi.restoreAllMocks();
    mockedInvoke.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("receives camelCase baseUrl from Tauri IPC and resolves Local API health to Online", async () => {
    mockedInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_backend_connection") {
        throw new Error("Backend is not currently running or initialized");
      }
      if (cmd === "start_backend") {
        return {
          port: 61530,
          token: "test-ipc-token",
          baseUrl: "http://127.0.0.1:61530",
        };
      }
      throw new Error(`Unexpected Tauri command: ${cmd}`);
    });

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        status: "UP",
        application: "typing-trainer",
        apiVersion: "v1",
      }),
    } as Response);

    const { result } = renderHook(() => useBackendHealth());

    expect(result.current.state).toBe("Starting");

    await waitFor(() => {
      expect(result.current.state).toBe("Online");
    });

    expect(result.current.port).toBe(61530);
    expect(result.current.error).toBeNull();
    expect(apiClient.getConnection()).toEqual({
      port: 61530,
      token: "test-ipc-token",
      baseUrl: "http://127.0.0.1:61530",
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      "http://127.0.0.1:61530/api/v1/health",
      expect.objectContaining({ method: "GET" })
    );
  });

  it("transitions to Offline when IPC payload lacks a valid baseUrl and health fetch fails", async () => {
    mockedInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_backend_connection") {
        return {
          port: 61530,
          token: "test-ipc-token",
          base_url: "http://127.0.0.1:61530",
        };
      }
      throw new Error(`Unexpected Tauri command: ${cmd}`);
    });

    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));

    const { result } = renderHook(() => useBackendHealth());

    await waitFor(() => {
      expect(result.current.state).toBe("Offline");
    });

    expect(result.current.error).toContain("Failed to fetch");
  });

  it("ignores stale attempt resolution after retry or unmount (PO-DASH-RACE)", async () => {
    let resolveFirstAttempt!: (val: { port: number; token: string; baseUrl: string }) => void;
    const firstAttemptPromise = new Promise<{ port: number; token: string; baseUrl: string }>(
      (res) => {
        resolveFirstAttempt = res;
      }
    );

    let callNum = 0;
    mockedInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_backend_connection") {
        throw new Error("not ready");
      }
      if (cmd === "start_backend") {
        callNum += 1;
        if (callNum === 1) {
          return firstAttemptPromise;
        }
        return {
          port: 62002,
          token: "newer-token",
          baseUrl: "http://127.0.0.1:62002",
        };
      }
      throw new Error(`Unexpected Tauri command: ${cmd}`);
    });

    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ status: "UP", application: "typing-trainer", apiVersion: "v1" }),
    } as Response);

    const { result, unmount } = renderHook(() => useBackendHealth());
    expect(result.current.state).toBe("Starting");

    // Wait until get_backend_connection rejects and first start_backend call is pending
    await waitFor(() => {
      expect(callNum).toBe(1);
    });

    // Manual retry starts newer attempt 2 which resolves first with port 62002
    result.current.retry();

    await waitFor(() => {
      expect(result.current.state).toBe("Online");
    });
    expect(result.current.port).toBe(62002);

    // Older attempt 1 now resolves with stale port 61111 -> must be ignored
    resolveFirstAttempt({
      port: 61111,
      token: "stale-token",
      baseUrl: "http://127.0.0.1:61111",
    });

    await new Promise((r) => setTimeout(r, 10));
    expect(result.current.port).toBe(62002);
    expect(apiClient.getConnection()?.token).toBe("newer-token");

    unmount();
  });
});
