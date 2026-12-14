/**
 * Demand-driven animation frame scheduler that automatically rests the GPU
 * once springs/keystrokes settle or while the window/component is hidden.
 */
export class FrameScheduler {
  private rafId: number | null = null;
  private isPaused = false;
  private isDisposed = false;
  private lastTickMs = 0;
  private activeUntilMs = 0;
  private readonly onTick: (dtSeconds: number, nowMs: number) => boolean;

  constructor(onTick: (dtSeconds: number, nowMs: number) => boolean) {
    this.onTick = onTick;
  }

  public wake(durationMs = 1400): void {
    if (this.isDisposed || this.isPaused) {
      return;
    }
    const now = performance.now();
    this.activeUntilMs = Math.max(this.activeUntilMs, now + durationMs);
    if (this.rafId === null) {
      this.lastTickMs = now;
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (paused && this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    } else if (!paused) {
      this.wake(600);
    }
  }

  public isRunning(): boolean {
    return this.rafId !== null;
  }

  private readonly loop = (nowMs: number): void => {
    this.rafId = null;
    if (this.isDisposed || this.isPaused) {
      return;
    }

    const rawDt = (nowMs - this.lastTickMs) / 1000;
    this.lastTickMs = nowMs;
    const dtSeconds = Math.min(Math.max(rawDt, 0.001), 0.05);

    const hasMoreMotion = this.onTick(dtSeconds, nowMs);
    if (hasMoreMotion || nowMs < this.activeUntilMs) {
      this.rafId = requestAnimationFrame(this.loop);
    }
  };

  public dispose(): void {
    this.isDisposed = true;
    this.isPaused = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
