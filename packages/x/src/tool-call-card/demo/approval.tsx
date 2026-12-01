import React, { useState } from 'react';
import { ToolCallCard } from '@aura-react-comp/x';
import type { ToolCallStatus } from '@aura-react-comp/x';

/** Human-in-the-Loop 审批流：待审批 → 加载中 → 已完成 / 已拒绝 */
export default () => {
  const [status, setStatus] = useState<ToolCallStatus>('awaiting-approval');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<unknown>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);

  const handleApprove = () => {
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      setStatus('success');
      setResult({ updatedFiles: ['packages/x/src/index.ts'], exitCode: 0 });
    }, 600);
  };

  const handleReject = () => {
    setStatus('error');
    setError('用户已拒绝本次写入操作');
  };

  return (
    <div style={{ maxWidth: 640 }}>
      <ToolCallCard
        name="apply_patch"
        title="写入导出索引文件"
        status={status}
        duration={status === 'success' ? 612 : undefined}
        args={{
          path: 'packages/x/src/index.ts',
          action: 'append_exports',
          symbols: ['ToolCallCard', 'ArtifactPanel'],
        }}
        result={result}
        error={error}
        actionLoading={loading}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    </div>
  );
};
