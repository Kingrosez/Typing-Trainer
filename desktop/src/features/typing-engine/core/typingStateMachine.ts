/**
 * Deterministic Finite State Machine for Typing Trainer Sessions (Stage 2.5.0)
 *
 * Implements strict state transitions:
 * IDLE -> [COUNTDOWN] -> RUNNING <-> PAUSED
 *                           |
 *                     +-----+-----+
 *                     |           |
 *                 COMPLETED    ABORTED
 *                     |           |
 *                     +-> IDLE <--+
 */

import type { EngineState } from '../types';

export type EngineEvent =
  | { type: 'START_COUNTDOWN' }
  | { type: 'START_RUNNING' }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'COMPLETE' }
  | { type: 'ABORT' }
  | { type: 'RESET' };

const VALID_TRANSITIONS: Record<EngineState, EngineEvent['type'][]> = {
  IDLE: ['START_COUNTDOWN', 'START_RUNNING'],
  COUNTDOWN: ['START_RUNNING', 'ABORT', 'RESET'],
  RUNNING: ['PAUSE', 'COMPLETE', 'ABORT', 'RESET'],
  PAUSED: ['RESUME', 'COMPLETE', 'ABORT', 'RESET'],
  COMPLETED: ['RESET'],
  ABORTED: ['RESET'],
};

/**
 * Validates whether an event is permitted in the current state.
 */
export function canTransition(currentState: EngineState, event: EngineEvent): boolean {
  const allowed = VALID_TRANSITIONS[currentState];
  return allowed ? allowed.includes(event.type) : false;
}

/**
 * Transitions the engine to the next deterministic state.
 * Throws an Error if an illegal transition is attempted.
 */
export function transitionEngine(currentState: EngineState, event: EngineEvent): EngineState {
  if (!canTransition(currentState, event)) {
    throw new Error(
      `Illegal typing engine transition from state "${currentState}" via event "${event.type}"`
    );
  }

  switch (event.type) {
    case 'START_COUNTDOWN':
      return 'COUNTDOWN';
    case 'START_RUNNING':
      return 'RUNNING';
    case 'PAUSE':
      return 'PAUSED';
    case 'RESUME':
      return 'RUNNING';
    case 'COMPLETE':
      return 'COMPLETED';
    case 'ABORT':
      return 'ABORTED';
    case 'RESET':
      return 'IDLE';
    default:
      return currentState;
  }
}
