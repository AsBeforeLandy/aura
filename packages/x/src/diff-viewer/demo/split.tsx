import React, { useState } from 'react';
import { DiffViewer } from '@aura-react-comp/x';
import type { DiffViewMode } from '@aura-react-comp/x';

const ORIGINAL = `const config = {
  model: 'gpt-4o-mini',
  temperature: 0.7,
  maxTokens: 2048,
  stream: false,
};`;

const MODIFIED = `const config = {
  model: 'claude-3-7-sonnet',
  temperature: 0.2,
  maxTokens: 8192,
  stream: true,
  thinking: { enabled: true, budgetTokens: 4096 },
};`;

/** Split 双栏对比与自定义扩展操作 */
export default () => {
  const [mode, setMode] = useState<DiffViewMode>('split');
  const [copiedCount, setCopiedCount] = useState(0);

  return (
    <DiffViewer
      original={ORIGINAL}
      modified={MODIFIED}
      fileName="src/agent/config.ts"
      language="typescript"
      mode={mode}
      onModeChange={setMode}
      maxHeight={260}
      onCopy={() => setCopiedCount((n) => n + 1)}
      extra={
        copiedCount > 0 ? (
          <span
            style={{
              fontSize: 12,
              color: 'var(--aura-text-secondary)',
            }}
          >
            {`已复制 ${copiedCount} 次`}
          </span>
        ) : null
      }
    />
  );
};
