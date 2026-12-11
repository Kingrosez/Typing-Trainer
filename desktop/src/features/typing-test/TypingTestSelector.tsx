import React from 'react';
import { useNavigate } from 'react-router-dom';
import { TypingTestConfigurator } from './components/TypingTestConfigurator';
import type { ActiveTestConfig } from './types';

const TypingTestSelector: React.FC = () => {
  const navigate = useNavigate();

  const handleStart = (config: ActiveTestConfig) => {
    navigate(
      `/typing-test?duration=${config.duration}&text=${encodeURIComponent(config.passage)}`
    );
  };

  return (
    <TypingTestConfigurator
      onStart={handleStart}
      onCancel={() => navigate('/')}
    />
  );
};

export default TypingTestSelector;
