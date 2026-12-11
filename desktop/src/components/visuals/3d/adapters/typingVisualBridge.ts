import type { KeystrokeVisualCommand } from '../types';

type VisualCommandListener = (command: KeystrokeVisualCommand) => void;

/**
 * Lightweight synchronous event bridge between the scoped DOM keystroke listener
 * and the imperative Three.js scene loop.
 * Decouples real-time 3D animations from React state updates so WPM/Accuracy calculations
 * never trigger 60 FPS virtual-DOM reconciliations.
 */
class TypingVisualBridge {
  private readonly listeners = new Set<VisualCommandListener>();
  private lastCommand: KeystrokeVisualCommand | null = null;

  public subscribe(listener: VisualCommandListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public emit(command: KeystrokeVisualCommand): void {
    this.lastCommand = command;
    for (const listener of this.listeners) {
      listener(command);
    }
  }

  public getLastCommand(): KeystrokeVisualCommand | null {
    return this.lastCommand;
  }

  public getListenerCount(): number {
    return this.listeners.size;
  }

  public reset(): void {
    this.lastCommand = null;
  }
}

export const typingVisualBridge = new TypingVisualBridge();
