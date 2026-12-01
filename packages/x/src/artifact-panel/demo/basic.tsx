import React from 'react';
import { ArtifactPanel } from '@aura-react-comp/x';

const DOC_MARKDOWN = `## Aura Agentic UI 架构说明

- **ToolCallCard**：透明呈现工具入参、执行状态与人工审批流。
- **ArtifactPanel**：分屏承载代码、Markdown 与沙箱 HTML 预览。

\`\`\`ts
export const ready = true;
\`\`\`
`;

const CODE_SNIPPET = `import React from 'react';
import { ToolCallCard } from '@aura-react-comp/x';

export function AgentStep() {
  return <ToolCallCard name="search_docs" status="success" duration={185} />;
}`;

/** 展示 Markdown 预览与 TSX 代码查看两种基础形态 */
export default () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
    <ArtifactPanel
      title="架构设计说明"
      subtitle="docs/agentic-ui.md · v1"
      type="markdown"
      content={DOC_MARKDOWN}
      downloadable
      filename="agentic-ui.md"
    />
    <ArtifactPanel
      title="AgentStep.tsx"
      subtitle="生成组件片段"
      type="code"
      language="tsx"
      content={CODE_SNIPPET}
      downloadable
    />
  </div>
);
