/**
 * High-Precision Monotonic Timer Hook for Typing Engine (Stage 2.5.2)
 *
 * Utilizes performance.now() via MonotonicClock to ensure strict monotonic progression
 * immune to OS clock changes.
 *
 * Mathematical model:
 * t_active = (current_time - session_start_time) - cumulative_pause_duration
 *
 * REV-02: Consumes the authoritative Zustand store clock by default.
 * Does NOT instantiate independent secondary clocks.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import type { EngineState } from '../types';
import { MonotonicClock } from '../core/monotonicClock';
import { useTypingEngineStore } from '../store/useTypingEngineStore';

// Re-export MonotonicClock for consumers
export { MonotonicClock };

export interface UseMonotonicTimerOptions {
  engineState: EngineState;
  targetDurationSeconds?: number;
  onExpire?: () => void;
  onTick?: (activeSeconds: number) => void;
  tickIntervalMs?: number; // default 100ms
  clock?: MonotonicClock; // optional injected clock for isolated unit tests
}

export function useMonotonicTimer({
  engineState,
  targetDurationSeconds,
  onExpire,
  onTick,
  tickIntervalMs = 100,
  clock: injectedClock,
}: UseMonotonicTimerOptions) {
  // REV-02: Store clock is authoritative; fallback strictly to injected clock if supplied
  const storeClock = useTypingEngineStore((s) => s.clock);
  const clock = injectedClock ?? storeClock;

  // Keep latest callbacks in refs to prevent interval teardown on rapid keystroke re-renders (REV-13 / REV-18)
  const onExpireRef = useRef(onExpire);
  const onTickRef = useRef(onTick);
  onExpireRef.current = onExpire;
  onTickRef.current = onTick;

  const [activeSeconds, setActiveSeconds] = useState<number>(() => clock.getActiveDurationSeconds());
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    targetDurationSeconds ?? 0
  );

  // Synchronize clock with engine state transitions
  useEffect(() => {
    if (engineState === 'RUNNING') {
      if (clock.getActiveDurationMs() === 0) {
        clock.start();
      } else {
        clock.resume();
      }
    } else if (engineState === 'PAUSED') {
      clock.pause();
    } else if (engineState === 'IDLE' || engineState === 'ABORTED') {
      clock.reset();
      setActiveSeconds(0);
      setRemainingSeconds(targetDurationSeconds ?? 0);
    }
  }, [engineState, targetDurationSeconds, clock]);

  // Periodic active ticker
  useEffect(() => {
    if (engineState !== 'RUNNING') {
      return;
    }

    const intervalId = window.setInterval(() => {
      const currentActive = clock.getActiveDurationSeconds();
      setActiveSeconds(currentActive);
      onTickRef.current?.(currentActive);

      if (targetDurationSeconds && targetDurationSeconds > 0) {
        const remaining = Math.max(0, targetDurationSeconds - currentActive);
        setRemainingSeconds(remaining);

        if (remaining <= 0) {
          window.clearInterval(intervalId);
          onExpireRef.current?.();
        }
      }
    }, tickIntervalMs);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [engineState, targetDurationSeconds, tickIntervalMs, clock]);

  const getActiveSeconds = useCallback(() => {
    return clock.getActiveDurationSeconds();
  }, [clock]);

  return {
    activeSeconds,
    remainingSeconds,
    getActiveSeconds,
    clock,
  };
}
