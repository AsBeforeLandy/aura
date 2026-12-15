import React, { useState } from 'react';
import { Sender, VoiceInput } from '@aura-react-comp/x';

/** 无缝嵌入 Sender 对话输入框 */
export default () => {
  const [value, setValue] = useState('');
  const [messages, setMessages] = useState<string[]>([]);

  const handleSubmit = (content: string) => {
    setMessages((prev) => [...prev, content]);
    setValue('');
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        maxWidth: 640,
      }}
    >
      {messages.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            padding: 12,
            borderRadius: 10,
            border: '1px solid var(--aura-border)',
            background: 'var(--aura-x-stage-bg)',
            fontSize: 13,
          }}
        >
          {messages.map((msg, idx) => (
            <div key={idx}>{`用户：${msg}`}</div>
          ))}
        </div>
      )}

      <Sender
        value={value}
        onChange={setValue}
        onSubmit={handleSubmit}
        placeholder="输入问题，或点击左下角麦克风进行语音输入..."
        footer={
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
            }}
          >
            <VoiceInput
              size="sm"
              showTranscript={false}
              onTranscript={(text) => setValue(text)}
              onFinish={(text) => setValue(text)}
            />
            <span style={{ fontSize: 12, color: 'var(--aura-text-tertiary)' }}>
              支持中文普通话实时转写
            </span>
          </div>
        }
      />
    </div>
  );
};
