import React, { useState } from 'react';
import { VoiceInput } from '@aura-react-comp/x';
import type { VoiceInputStatus } from '@aura-react-comp/x';

/** 基础语音输入与实时转写 */
export default () => {
  const [status, setStatus] = useState<VoiceInputStatus>('idle');
  const [finalText, setFinalText] = useState('');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <VoiceInput
          size="md"
          showTranscript
          maxDurationMs={30000}
          onStatusChange={setStatus}
          onFinish={(text) => setFinalText(text)}
        />
        <span style={{ fontSize: 12, color: 'var(--aura-text-secondary)' }}>
          {`当前状态：${status}`}
        </span>
      </div>

      {finalText && (
        <div
          style={{
            padding: '8px 12px',
            borderRadius: 8,
            border: '1px solid var(--aura-border)',
            background: 'var(--aura-x-stage-bg)',
            fontSize: 13,
          }}
        >
          {`最终转写结果：${finalText}`}
        </div>
      )}
    </div>
  );
};
