/**
 * Unit Tests for Typing State Machine (Stage 2.5.2)
 *
 * Verifies:
 * - REV-03: PAUSED -> COMPLETE transition
 * - REV-04: Strict FSM Reset Enforcement (RUNNING -> RESET, PAUSED -> RESET, COMPLETED -> RESET, ABORTED -> RESET)
 * - Strict rejection of invalid transitions (e.g. IDLE -> RESET)
 */

import { describe, it, expect } from 'vitest';
import { canTransition, transitionEngine } from '../core/typingStateMachine';

describe('typingStateMachine (Stage 2.5.2)', () => {
  describe('REV-03: PAUSED to COMPLETE Transition', () => {
    it('allows PAUSED -> COMPLETE transition', () => {
      expect(canTransition('PAUSED', { type: 'COMPLETE' })).toBe(true);
      expect(transitionEngine('PAUSED', { type: 'COMPLETE' })).toBe('COMPLETED');
    });

    it('preserves RUNNING -> COMPLETE transition', () => {
      expect(canTransition('RUNNING', { type: 'COMPLETE' })).toBe(true);
      expect(transitionEngine('RUNNING', { type: 'COMPLETE' })).toBe('COMPLETED');
    });
  });

  describe('REV-04: Strict FSM Reset Transitions', () => {
    it('allows RUNNING -> RESET transition to IDLE', () => {
      expect(canTransition('RUNNING', { type: 'RESET' })).toBe(true);
      expect(transitionEngine('RUNNING', { type: 'RESET' })).toBe('IDLE');
    });

    it('allows PAUSED -> RESET transition to IDLE', () => {
      expect(canTransition('PAUSED', { type: 'RESET' })).toBe(true);
      expect(transitionEngine('PAUSED', { type: 'RESET' })).toBe('IDLE');
    });

    it('allows COMPLETED -> RESET transition to IDLE', () => {
      expect(canTransition('COMPLETED', { type: 'RESET' })).toBe(true);
      expect(transitionEngine('COMPLETED', { type: 'RESET' })).toBe('IDLE');
    });

    it('allows ABORTED -> RESET transition to IDLE', () => {
      expect(canTransition('ABORTED', { type: 'RESET' })).toBe(true);
      expect(transitionEngine('ABORTED', { type: 'RESET' })).toBe('IDLE');
    });

    it('allows COUNTDOWN -> RESET transition to IDLE', () => {
      expect(canTransition('COUNTDOWN', { type: 'RESET' })).toBe(true);
      expect(transitionEngine('COUNTDOWN', { type: 'RESET' })).toBe('IDLE');
    });

    it('strictly REJECTS IDLE -> RESET as an illegal transition', () => {
      expect(canTransition('IDLE', { type: 'RESET' })).toBe(false);
      expect(() => transitionEngine('IDLE', { type: 'RESET' })).toThrowError(
        /Illegal typing engine transition from state "IDLE" via event "RESET"/
      );
    });

    it('strictly rejects illegal transitions from COMPLETED (except RESET)', () => {
      expect(canTransition('COMPLETED', { type: 'START_RUNNING' })).toBe(false);
      expect(() => transitionEngine('COMPLETED', { type: 'START_RUNNING' })).toThrowError(
        /Illegal typing engine transition/
      );
      expect(canTransition('COMPLETED', { type: 'PAUSE' })).toBe(false);
      expect(() => transitionEngine('COMPLETED', { type: 'PAUSE' })).toThrowError(
        /Illegal typing engine transition/
      );
    });
  });
});
