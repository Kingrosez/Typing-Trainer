/**
 * High-Precision Monotonic Clock (Stage 2.5.2)
 *
 * Provides microsecond-level timing using performance.now(), immune to system wall-clock
 * skew or NTP adjustments. Accurately tracks session start, active elapsed intervals,
 * and accumulated pause durations.
 *
 * Mathematical model:
 * t_active = (t_current - t_start) - t_accumulated_pause
 */

export class MonotonicClock {
  private startTime: number | null = null;
  private endTime: number | null = null;
  private pauseStartTime: number | null = null;
  private cumulativePauseMs: number = 0;
  private pauseCount: number = 0;
  private isRunning: boolean = false;
  private isPaused: boolean = false;

  /**
   * Starts the monotonic timer at the given timestamp (defaults to performance.now()).
   */
  public start(now: number = performance.now()): void {
    this.startTime = now;
    this.endTime = null;
    this.pauseStartTime = null;
    this.cumulativePauseMs = 0;
    this.pauseCount = 0;
    this.isRunning = true;
    this.isPaused = false;
  }

  /**
   * Pauses the monotonic timer at the given timestamp.
   */
  public pause(now: number = performance.now()): void {
    if (this.isRunning && !this.isPaused) {
      this.pauseStartTime = now;
      this.pauseCount += 1;
      this.isPaused = true;
    }
  }

  /**
   * Resumes the monotonic timer from pause, accumulating the paused duration.
   */
  public resume(now: number = performance.now()): void {
    if (this.isRunning && this.isPaused && this.pauseStartTime !== null) {
      const pausedDelta = Math.max(0, now - this.pauseStartTime);
      this.cumulativePauseMs += pausedDelta;
      this.pauseStartTime = null;
      this.isPaused = false;
    }
  }

  /**
   * Finalizes an in-flight pause interval without resuming playback (REV-03).
   * Essential when completing a session directly from PAUSED state.
   */
  public finalizeCurrentPause(now: number = performance.now()): void {
    if (this.isRunning && this.isPaused && this.pauseStartTime !== null) {
      const pausedDelta = Math.max(0, now - this.pauseStartTime);
      this.cumulativePauseMs += pausedDelta;
      this.pauseStartTime = null;
      this.isPaused = false;
    }
  }

  /**
   * Stops the clock and finalizes any active pause interval.
   */
  public stop(now: number = performance.now()): void {
    this.finalizeCurrentPause(now);
    this.endTime = now;
    this.isRunning = false;
  }

  /**
   * Returns whether the clock is currently paused.
   */
  public isCurrentlyPaused(): boolean {
    return this.isPaused;
  }

  /**
   * Returns whether the clock has been started and not yet stopped.
   */
  public isClockRunning(): boolean {
    return this.isRunning;
  }

  /**
   * Returns the cumulative paused duration in milliseconds.
   */
  public getCumulativePauseDurationMs(): number {
    return this.cumulativePauseMs;
  }

  /**
   * Returns the cumulative paused duration in fractional seconds.
   */
  public getCumulativePauseSeconds(): number {
    return this.cumulativePauseMs / 1000.0;
  }

  /**
   * Returns the total count of pause events during this session.
   */
  public getPauseCount(): number {
    return this.pauseCount;
  }

  /**
   * Returns active typing duration in milliseconds (strictly excluding pause intervals).
   */
  public getActiveDurationMs(now: number = performance.now()): number {
    if (this.startTime === null) {
      return 0;
    }

    if (this.isPaused && this.pauseStartTime !== null) {
      // While paused, duration remains frozen at the moment of pause
      const totalElapsedAtPause = this.pauseStartTime - this.startTime;
      return Math.max(0, totalElapsedAtPause - this.cumulativePauseMs);
    }

    const effectiveEnd = this.endTime !== null ? this.endTime : now;
    const totalElapsed = effectiveEnd - this.startTime;
    return Math.max(0, totalElapsed - this.cumulativePauseMs);
  }

  /**
   * Returns active typing duration in fractional seconds.
   */
  public getActiveDurationSeconds(now: number = performance.now()): number {
    return this.getActiveDurationMs(now) / 1000.0;
  }

  /**
   * Resets the clock to pristine state.
   */
  public reset(): void {
    this.startTime = null;
    this.endTime = null;
    this.pauseStartTime = null;
    this.cumulativePauseMs = 0;
    this.pauseCount = 0;
    this.isRunning = false;
    this.isPaused = false;
  }
}
