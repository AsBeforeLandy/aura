import React, { useState } from 'react';
import { DiffViewer } from '@aura-react-comp/x';
import type { DiffStatus } from '@aura-react-comp/x';

const ORIGINAL = `export async function fetchUser(id: string) {
  const res = await fetch('/api/users/' + id);
  return res.json();
}`;

const MODIFIED = `export async function fetchUser(id: string, signal?: AbortSignal) {
  const res = await fetch(\`/api/users/\${encodeURIComponent(id)}\`, { signal });
  if (!res.ok) {
    throw new Error(\`Request failed: \${res.status}\`);
  }
  return res.json();
}`;

/** AI 代码修改审阅 + Accept / Reject 交互 */
export default () => {
  const [status, setStatus] = useState<DiffStatus>('pending');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <DiffViewer
        original={ORIGINAL}
        modified={MODIFIED}
        fileName="src/services/user.ts"
        language="typescript"
        status={status}
        onAccept={() => setStatus('accepted')}
        onReject={() => setStatus('rejected')}
        extra={
          status !== 'pending' ? (
            <button
              type="button"
              onClick={() => setStatus('pending')}
              style={{
                padding: '3px 8px',
                borderRadius: 6,
                border: '1px solid var(--aura-border)',
                background: 'var(--aura-bg)',
                color: 'var(--aura-text-secondary)',
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              重新审阅
            </button>
          ) : null
        }
      />
    </div>
  );
};
