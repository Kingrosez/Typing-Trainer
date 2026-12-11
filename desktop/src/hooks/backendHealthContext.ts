import { createContext, useContext } from "react";
import type { ConnectionState } from "../services/api/types";

export interface BackendHealthState {
  state: ConnectionState;
  port: number | null;
  error: string | null;
  lastChecked: Date | null;
  retry: () => void;
}

export const BackendHealthContext = createContext<BackendHealthState | null>(null);

export function useOptionalBackendHealth(): BackendHealthState | null {
  return useContext(BackendHealthContext);
}
