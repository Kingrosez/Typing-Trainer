/**
 * Unit Tests for Monotonic Timer Precision, Pause Freezing, and Authoritative Store Clock (Stage 2.5.2)
 *
 * Implements test specifications:
 * - TC-ENG-09: Pause Duration Subtraction
 * - TC-ENG-10: Clock Immunity to OS Clock Changes
 * - REV-02: Authoritative Store Clock (no secondary clock instantiation, timer alignment)
 * - REV-03: Finalize in-flight pause interval when completing from PAUSED state
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { MonotonicClock } from '../core/monotonicClock';
import { useMonotonicTimer } from '../hooks/useMonotonicTimer';
import { useTypingEngineStore } from '../store/useTypingEngineStore';

describe('monotonicTimer (Stage 2.5.2)', () => {
  let clock: MonotonicClock;

  beforeEach(() => {
    clock = new MonotonicClock();
    const s = useTypingEngineStore.getState();
    if (s.engineState !== 'IDLE') {
      s.resetSession();
    }
  });

  describe('TC-ENG-09: Pause Duration Subtraction', () => {
    it('accurately subtracts cumulative paused duration from total active time', () => {
      const t0 = 1000.0;
      clock.start(t0);

      const tPause = t0 + 10000.0; // after 10s active
      clock.pause(tPause);

      // While paused at T=15s (5s into pause), active duration must remain frozen at exactly 10s
      const tDuringPause = t0 + 15000.0;
      expect(clock.getActiveDurationSeconds(tDuringPause)).toBeCloseTo(10.0, 2);

      const tResume = tPause + 15000.0; // 15s pause duration
      clock.resume(tResume);

      const tEnd = tResume + 10000.0; // 10s more active
      const activeSeconds = clock.getActiveDurationSeconds(tEnd);
      const pausedSeconds = clock.getCumulativePauseDurationMs() / 1000.0;

      // Assertions
      expect(activeSeconds).toBeCloseTo(20.0, 2);
      expect(pausedSeconds).toBeCloseTo(15.0, 2);
    });

    it('handles multiple consecutive pause intervals cleanly', () => {
      clock.start(0);
      clock.pause(5000);
      clock.resume(8000);
      clock.pause(13000);
      clock.resume(15000);

      const activeSeconds = clock.getActiveDurationSeconds(20000);
      const totalPaused = clock.getCumulativePauseDurationMs();

      // Total wall time = 20s. Pauses = 3s + 2s = 5s. Active = 15s.
      expect(activeSeconds).toBeCloseTo(15.0, 2);
      expect(totalPaused).toBe(5000);
    });
  });

  describe('REV-03: Finalize In-Flight Pause', () => {
    it('finalizes active pause interval when stopped or completed directly while paused', () => {
      clock.start(1000);
      // Run for 4 seconds, then pause at t = 5000
      clock.pause(5000);
      expect(clock.isCurrentlyPaused()).toBe(true);
      expect(clock.getCumulativePauseDurationMs()).toBe(0); // in-flight pause not yet accumulated

      // Finalize pause at t = 8000 (3000ms pause)
      clock.finalizeCurrentPause(8000);

      expect(clock.isCurrentlyPaused()).toBe(false);
      expect(clock.getCumulativePauseDurationMs()).toBe(3000);
      expect(clock.getActiveDurationSeconds(8000)).toBeCloseTo(4.0, 2);
    });

    it('stop() finalizes in-flight pause and sets isRunning to false', () => {
      clock.start(0);
      clock.pause(2000);
      clock.stop(5000);

      expect(clock.isClockRunning()).toBe(false);
      expect(clock.isCurrentlyPaused()).toBe(false);
      expect(clock.getCumulativePauseDurationMs()).toBe(3000);
      expect(clock.getActiveDurationSeconds(5000)).toBeCloseTo(2.0, 2);
    });
  });

  describe('TC-ENG-10: Clock Immunity to OS Clock Changes', () => {
    it('is strictly immune to artificial jumps in Date.now() / system clock', () => {
      const perfT0 = performance.now();
      clock.start(perfT0);

      const originalDateNow = Date.now;
      try {
        Date.now = () => originalDateNow() + 7200000;
        const perfT1 = perfT0 + 5000.0;
        const activeSeconds = clock.getActiveDurationSeconds(perfT1);

        expect(activeSeconds).toBeCloseTo(5.0, 2);
      } finally {
        Date.now = originalDateNow;
      }
    });
  });

  describe('REV-02: useMonotonicTimer Authoritative Store Clock', () => {
    it('uses the authoritative store clock by default and constructs no secondary clock', () => {
      const store = useTypingEngineStore.getState();
      const storeClock = store.clock;

      const { result } = renderHook(() =>
        useMonotonicTimer({ engineState: 'IDLE' })
      );

      // Hook clock must refer to the exact store clock instance
      expect(result.current.clock).toBe(storeClock);
    });

    it('allows injecting a custom clock for isolated test harnesses', () => {
      const injectedClock = new MonotonicClock();
      const { result } = renderHook(() =>
        useMonotonicTimer({ engineState: 'IDLE', clock: injectedClock })
      );

      expect(result.current.clock).toBe(injectedClock);
      expect(result.current.clock).not.toBe(useTypingEngineStore.getState().clock);
    });

    it('reflects active seconds from the store clock with zero drift', () => {
      const store = useTypingEngineStore.getState();
      store.initializeSession('authoritative clock test');
      const t0 = 1000;
      store.startRunning();
      store.clock.start(t0);
      const t1 = 2500;
      store.clock.stop(t1);

      const { result } = renderHook(() =>
        useMonotonicTimer({ engineState: 'COMPLETED' })
      );

      const activeFromHook = result.current.getActiveSeconds();
      const activeFromStore = store.clock.getActiveDurationSeconds();

      expect(result.current.clock).toBe(store.clock);
      expect(activeFromHook).toBe(activeFromStore);
      expect(activeFromHook).toBe(1.5);
    });
  });
});
