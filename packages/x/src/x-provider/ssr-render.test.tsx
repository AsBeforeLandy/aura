// @vitest-environment node
import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { XProvider } from './index';
import { Folder } from '../folder/index';
import { ThoughtChain } from '../thought-chain/index';
import type { ThoughtChainItem } from '../thought-chain/index';
import { ToolCallCard } from '../tool-call-card/index';
import { ArtifactPanel } from '../artifact-panel/index';
import { DiffViewer } from '../diff-viewer/index';
import { TaskGraph } from '../task-graph/index';
import { VoiceInput } from '../voice-input/index';
import { TokenUsage } from '../token-usage/index';

/**
 * SSR 渲染回归：在无 DOM 的真实 Node 环境用 renderToString 渲染。
 * XProvider 的运行时颜色读取（useRuntimeThemeColors → readRuntimeAuraColors）
 * 带浏览器 API 守卫与回退，服务端渲染不应抛错。
 */

const items: ThoughtChainItem[] = [
  { key: 'a', title: '检索知识库', status: 'success' },
  { key: 'b', title: '生成结论', status: 'success' },
];

describe('x 包 SSR 渲染', () => {
  it('XProvider 包裹 children 可服务端渲染', () => {
    const html = renderToString(
      <XProvider>
        <div>AI 内容</div>
      </XProvider>,
    );

    expect(html).not.toBe('');
    expect(html).toContain('AI 内容');
  });

  it('XProvider 包裹 ThoughtChain 可服务端渲染', () => {
    const html = renderToString(
      <XProvider>
        <ThoughtChain items={items} />
      </XProvider>,
    );

    expect(html).not.toBe('');
  });

  it('XProvider 包裹 ToolCallCard 可服务端渲染', () => {
    const html = renderToString(
      <XProvider>
        <ToolCallCard
          name="search_docs"
          title="检索知识库"
          status="awaiting-approval"
          duration={180}
          args={{ query: 'ssr' }}
          onApprove={() => {}}
          onReject={() => {}}
        />
      </XProvider>,
    );

    expect(html).toContain('检索知识库');
    expect(html).toContain('允许执行');
  });

  it('XProvider 包裹 ArtifactPanel 可服务端渲染', () => {
    const html = renderToString(
      <XProvider>
        <ArtifactPanel
          title="服务端预览"
          type="html"
          content="<p>SSR OK</p>"
          downloadable
        />
      </XProvider>,
    );

    expect(html).toContain('服务端预览');
    expect(html).toContain('allow-scripts');
  });

  it('XProvider（暗色+紧凑+自定义主色）包裹带右键菜单的 Folder 可服务端渲染', () => {
    const html = renderToString(
      <XProvider dark compact colorPrimary="#2563eb">
        <Folder
          treeData={[
            { title: 'README.md', path: 'README.md', content: '# SSR' },
          ]}
          contextMenu={[{ key: 'rename', label: '重命名' }]}
        />
      </XProvider>,
    );

    expect(html).toContain('aura-x-provider--compact');
    expect(html).toContain('data-theme="dark"');
    expect(html).toContain('README.md');
  });

  it('XProvider 包裹 DiffViewer 可服务端渲染', () => {
    const html = renderToString(
      <XProvider>
        <DiffViewer
          original="const a = 1;"
          modified="const a = 2;"
          fileName="src/demo.ts"
          language="ts"
          status="pending"
          onAccept={() => {}}
          onReject={() => {}}
        />
      </XProvider>,
    );

    expect(html).toContain('src/demo.ts');
    expect(html).toContain('待审阅');
    expect(html).toContain('接受修改');
  });

  it('XProvider 包裹 TaskGraph 可服务端渲染', () => {
    const html = renderToString(
      <XProvider>
        <TaskGraph
          nodes={[
            {
              id: 't1',
              title: '规划阶段',
              agent: 'Planner',
              status: 'success',
              durationMs: 320,
              tokens: 900,
            },
            {
              id: 't2',
              title: '实现阶段',
              agent: 'Coder',
              status: 'running',
            },
          ]}
        />
      </XProvider>,
    );

    expect(html).toContain('规划阶段');
    expect(html).toContain('Planner');
    expect(html).toContain('role="progressbar"');
  });

  it('XProvider 包裹 VoiceInput 可服务端渲染且不访问 window', () => {
    const html = renderToString(
      <XProvider>
        <VoiceInput lang="zh-CN" showTranscript />
      </XProvider>,
    );

    expect(html).toContain('aura-x-voice-input');
    expect(html).toContain('开始语音输入');
  });

  it('XProvider 包裹 TokenUsage 可服务端渲染', () => {
    const html = renderToString(
      <XProvider>
        <TokenUsage
          inputTokens={48_000}
          cachedTokens={12_000}
          outputTokens={6_000}
          maxTokens={128_000}
          costUsd={0.0142}
          onCompact={() => {}}
        />
      </XProvider>,
    );

    expect(html).toContain('上下文用量');
    expect(html).toContain('$0.0142');
    expect(html).toContain('压缩上下文');
  });
});
