/**
 * TypingTestRoute (Stage 2.5.2)
 *
 * Coordinates SCR-201 Typing Test Configurator, SCR-202 Live Typing Arena,
 * and SCR-203 Results Scorecard.
 * Parses initial URL search parameters and coordinates full test lifecycle.
 */

import React, { useState, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { TypingTestConfigurator } from './components/TypingTestConfigurator';
import { TypingTestArena } from './components/TypingTestArena';
import { TypingTestResults } from './components/TypingTestResults';
import { useTypingEngineStore } from '../typing-engine';
import type { SessionCompletionPayload } from '../typing-engine/types';
import type { ActiveTestConfig, CorpusCategory } from './types';

interface CompletedTestState {
  payload: SessionCompletionPayload;
  config: ActiveTestConfig;
  sessionId: string;
  consistency: number | null;
  wpmHistory: number[];
  pauseCount: number;
  cumulativePauseSeconds: number;
  rawIkis: number[];
  correctedErrors: number;
}

export const TypingTestRoute: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Expose store on window strictly in development and test environments; never in production
  if (typeof window !== 'undefined' && Boolean(import.meta.env?.DEV)) {
    (window as unknown as Record<string, unknown>).__typingEngineStore = useTypingEngineStore;
  }

  // Parse query parameters for pre-configuration
  const queryParams = new URLSearchParams(location.search);
  const rawDuration = parseInt(queryParams.get('duration') || '60', 10);
  const initialDuration = isNaN(rawDuration) ? 60 : rawDuration;
  const initialCustomText = decodeURIComponent(queryParams.get('text') || '');
  const initialCorpus: CorpusCategory = initialCustomText ? 'custom' : 'common';

  // State: whether test session has been configured & handed off to SCR-202
  const [configuredSession, setConfiguredSession] = useState<ActiveTestConfig | null>(null);

  // State: completed session handed off to SCR-203 Results Scorecard
  const [completedTest, setCompletedTest] = useState<CompletedTestState | null>(null);

  // Counter key to force fresh arena mount on retries
  const [arenaKey, setArenaKey] = useState<number>(0);

  // Track active session submission so rapid retry/subsequent runs never read stale pre-commit DB state
  const pendingSubmissionRef = useRef<Promise<void> | null>(null);

  const waitForPriorSubmission = useCallback(async () => {
    const inFlight = pendingSubmissionRef.current;
    if (inFlight) {
      await inFlight;
    }
  }, []);

  const handleSubmissionPromise = useCallback((promise: Promise<void>) => {
    const tracked = promise.finally(() => {
      if (pendingSubmissionRef.current === tracked) {
        pendingSubmissionRef.current = null;
      }
    });
    pendingSubmissionRef.current = tracked;
  }, []);

  const handleStartSession = (config: ActiveTestConfig) => {
    setCompletedTest(null);
    setConfiguredSession(config);
    setArenaKey((k) => k + 1);
  };

  const handleReconfigure = () => {
    setCompletedTest(null);
    setConfiguredSession(null);
  };

  const handleArenaComplete = useCallback(
    (payload: SessionCompletionPayload) => {
      const storeState = useTypingEngineStore.getState();
      setCompletedTest({
        payload,
        config: configuredSession!,
        sessionId: crypto.randomUUID(),
        consistency: storeState.metrics.consistency,
        wpmHistory: [...storeState.wpmHistory],
        pauseCount: storeState.clock.getPauseCount(),
        cumulativePauseSeconds: storeState.clock.getCumulativePauseSeconds(),
        rawIkis: [...storeState.rawIkis],
        correctedErrors: storeState.metrics.correctedErrors,
      });
    },
    [configuredSession]
  );

  const handleRetrySameTest = useCallback(() => {
    const store = useTypingEngineStore.getState();
    if (store.engineState !== 'IDLE') {
      store.resetSession();
    }
    setCompletedTest(null);
    setArenaKey((k) => k + 1);
  }, []);

  const handleReturnToDashboard = useCallback(() => {
    setCompletedTest(null);
    setConfiguredSession(null);
    navigate('/');
  }, [navigate]);

  // SCR-203 Results Scorecard (Stage 2.5.2 Step 4)
  if (completedTest) {
    return (
      <TypingTestResults
        key={completedTest.sessionId}
        payload={completedTest.payload}
        config={completedTest.config}
        sessionId={completedTest.sessionId}
        consistency={completedTest.consistency}
        wpmHistory={completedTest.wpmHistory}
        pauseCount={completedTest.pauseCount}
        cumulativePauseSeconds={completedTest.cumulativePauseSeconds}
        rawIkis={completedTest.rawIkis}
        correctedErrors={completedTest.correctedErrors}
        waitForPriorSubmission={waitForPriorSubmission}
        onSubmissionPromise={handleSubmissionPromise}
        onRetry={handleRetrySameTest}
        onConfigureNew={handleReconfigure}
        onReturnToDashboard={handleReturnToDashboard}
        onPracticeWeakKeys={(weakKeys) =>
          navigate(`/skill-drills?keys=${weakKeys.map((k) => encodeURIComponent(k)).join(',')}`)
        }
      />
    );
  }

  // SCR-201 Configurator
  if (!configuredSession) {
    return (
      <TypingTestConfigurator
        initialDuration={initialDuration}
        initialCorpus={initialCorpus}
        initialCustomText={initialCustomText}
        onStart={handleStartSession}
        onCancel={() => navigate('/')}
      />
    );
  }

  // SCR-202 Live Typing Arena (Stage 2.5.2 Step 3)
  return (
    <TypingTestArena
      key={arenaKey}
      config={configuredSession}
      onComplete={handleArenaComplete}
      onRestart={handleReconfigure}
      onExit={() => setConfiguredSession(null)}
    />
  );
};

export default TypingTestRoute;
