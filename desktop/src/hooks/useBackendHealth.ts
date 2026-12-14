import { useState, useEffect, useCallback, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { apiClient } from "../services/api/apiClient";
import { healthService } from "../services/api/healthService";
import type { BackendConnectionInfo, ConnectionState } from "../services/api/types";
import type { BackendHealthState } from "./backendHealthContext";

export type { BackendHealthState };
export { BackendHealthContext, useOptionalBackendHealth } from "./backendHealthContext";

export function useBackendHealth(): BackendHealthState {
  const [connectionState, setConnectionState] = useState<ConnectionState>("Starting");
  const [port, setPort] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const checkCountRef = useRef(0);
  const isMountedRef = useRef(true);
  const attemptSeqRef = useRef(0);

  const initBackendConnection = useCallback(async () => {
    const attemptId = ++attemptSeqRef.current;
    checkCountRef.current = 0;

    try {
      if (isMountedRef.current) {
        setConnectionState("Starting");
        setError(null);
      }

      // 1. Attempt to get connection info from Tauri backend supervisor
      let connectionInfo: BackendConnectionInfo;
      try {
        connectionInfo = await invoke<BackendConnectionInfo>("get_backend_connection");
      } catch {
        // If not started yet, instruct Tauri to start backend
        connectionInfo = await invoke<BackendConnectionInfo>("start_backend");
      }

      if (!isMountedRef.current || attemptId !== attemptSeqRef.current) {
        return;
      }

      // 2. Set API client credentials in memory before probing health
      apiClient.setConnection(connectionInfo);
      setPort(connectionInfo.port);

      // 3. Verify health via actual endpoint call
      const health = await healthService.checkHealth();
      if (!isMountedRef.current || attemptId !== attemptSeqRef.current) {
        return;
      }

      if (health.status === "UP") {
        checkCountRef.current = 0;
        setConnectionState("Online");
        setLastChecked(new Date());
        setError(null);
      } else {
        setConnectionState("Error");
        setError(`Unexpected health response status: ${health.status}`);
      }
    } catch (err: unknown) {
      if (!isMountedRef.current || attemptId !== attemptSeqRef.current) {
        return;
      }
      setConnectionState("Offline");
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  // Initialize on mount and invalidate any in-flight attempt on unmount
  useEffect(() => {
    isMountedRef.current = true;
    void initBackendConnection();
    return () => {
      isMountedRef.current = false;
      attemptSeqRef.current += 1;
    };
  }, [initBackendConnection]);

  // Periodic heartbeat every 15 seconds
  useEffect(() => {
    if (connectionState !== "Online") return;

    const interval = setInterval(async () => {
      try {
        const health = await healthService.checkHealth();
        if (!isMountedRef.current) return;
        if (health.status === "UP") {
          checkCountRef.current = 0;
          setLastChecked(new Date());
        } else {
          setConnectionState("Reconnecting");
        }
      } catch {
        if (!isMountedRef.current) return;
        checkCountRef.current += 1;
        if (checkCountRef.current > 2) {
          setConnectionState("Offline");
        } else {
          setConnectionState("Reconnecting");
        }
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [connectionState]);

  return {
    state: connectionState,
    port,
    error,
    lastChecked,
    retry: initBackendConnection,
  };
}
