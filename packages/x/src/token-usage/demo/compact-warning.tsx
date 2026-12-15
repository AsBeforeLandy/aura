import React, { useState } from 'react';
import { TokenUsage } from '@aura-react-comp/x';

/** 紧凑顶栏模式与高水位一键压缩 */
export default () => {
  const [inputTokens, setInputTokens] = useState(112_000);
  const [outputTokens, setOutputTokens] = useState(6_400);

  const handleCompact = () => {
    setInputTokens(28_000);
    setOutputTokens(2_400);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 12px',
          borderRadius: 10,
          border: '1px solid var(--aura-border)',
          background: 'var(--aura-x-stage-bg)',
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 600 }}>Agent 会话工作台</span>
        <TokenUsage
          inputTokens={inputTokens}
          outputTokens={outputTokens}
          maxTokens={128_000}
          costUsd={inputTokens > 50_000 ? 0.0942 : 0.0215}
          compact
          onCompact={handleCompact}
        />
      </div>

      {inputTokens < 50_000 && (
        <button
          type="button"
          onClick={() => {
            setInputTokens(112_000);
            setOutputTokens(6_400);
          }}
          style={{
            alignSelf: 'flex-start',
            padding: '4px 10px',
            borderRadius: 6,
            border: '1px solid var(--aura-border)',
            background: 'var(--aura-bg)',
            color: 'var(--aura-text-secondary)',
            fontSize: 12,
            cursor: 'pointer',
          }}
        >
          恢复高水位状态
        </button>
      )}
    </div>
  );
};
