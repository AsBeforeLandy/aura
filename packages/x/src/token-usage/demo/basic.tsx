import React, { useState } from 'react';
import { TokenUsage } from '@aura-react-comp/x';

const PRESETS = [
  {
    label: '常规问答',
    inputTokens: 18_400,
    cachedTokens: 9_600,
    outputTokens: 3_200,
    reasoningTokens: 1_800,
    costUsd: 0.0142,
  },
  {
    label: '长上下文分析',
    inputTokens: 64_000,
    cachedTokens: 22_000,
    outputTokens: 8_500,
    reasoningTokens: 6_200,
    costUsd: 0.0684,
  },
  {
    label: '深度推理高水位',
    inputTokens: 78_000,
    cachedTokens: 18_000,
    outputTokens: 11_000,
    reasoningTokens: 12_400,
    costUsd: 0.1425,
  },
] as const;

/** 标准多段占比与费用卡片 */
export default () => {
  const [idx, setIdx] = useState(0);
  const current = PRESETS[idx];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        maxWidth: 560,
      }}
    >
      <div style={{ display: 'flex', gap: 8 }}>
        {PRESETS.map((item, i) => (
          <button
            key={item.label}
            type="button"
            onClick={() => setIdx(i)}
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              border: '1px solid var(--aura-border)',
              background:
                idx === i ? 'var(--aura-x-accent-soft)' : 'var(--aura-bg)',
              color:
                idx === i
                  ? 'var(--aura-x-accent)'
                  : 'var(--aura-text-secondary)',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <TokenUsage
        inputTokens={current.inputTokens}
        cachedTokens={current.cachedTokens}
        outputTokens={current.outputTokens}
        reasoningTokens={current.reasoningTokens}
        maxTokens={128_000}
        costUsd={current.costUsd}
      />
    </div>
  );
};
