import React, { useRef } from 'react';
import { Anchor, type AnchorLinkItemProps } from '@aura-react-comp/design';

const ITEMS: AnchorLinkItemProps[] = [
  {
    key: 'overview',
    href: '#anchor-demo-overview',
    title: '一、设计概览',
  },
  {
    key: 'architecture',
    href: '#anchor-demo-arch',
    title: '二、系统架构',
    children: [
      {
        key: 'arch-layer',
        href: '#anchor-demo-arch-layer',
        title: '分层职责',
      },
      {
        key: 'arch-perf',
        href: '#anchor-demo-arch-perf',
        title: '性能基线',
      },
    ],
  },
  {
    key: 'release',
    href: '#anchor-demo-release',
    title: '三、发布清单',
  },
];

/** 竖排多级目录与指定滚动容器联动 */
export default () => {
  const scrollBoxRef = useRef<HTMLDivElement | null>(null);

  return (
    <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
      <div
        ref={scrollBoxRef}
        style={{
          flex: 1,
          height: 240,
          overflowY: 'auto',
          padding: 16,
          border: '1px solid var(--aura-border)',
          borderRadius: 'var(--aura-radius-md)',
        }}
      >
        <section id="anchor-demo-overview" style={{ minHeight: 160 }}>
          <h4>一、设计概览</h4>
          <p>滚动当前容器内容，右侧多级目录将实时高亮所处章节。</p>
        </section>
        <section id="anchor-demo-arch" style={{ minHeight: 140 }}>
          <h4>二、系统架构</h4>
          <p>包含核心分层职责与性能基线两个子章节。</p>
        </section>
        <section id="anchor-demo-arch-layer" style={{ minHeight: 140 }}>
          <h5>分层职责</h5>
          <p>纯逻辑抽离至无副作用工具层，渲染层专注状态与无障碍语义。</p>
        </section>
        <section id="anchor-demo-arch-perf" style={{ minHeight: 140 }}>
          <h5>性能基线</h5>
          <p>高频滚动事件通过 requestAnimationFrame 按帧合并计算。</p>
        </section>
        <section id="anchor-demo-release" style={{ minHeight: 180 }}>
          <h4>三、发布清单</h4>
          <p>完成单测覆盖、样式令牌校验与构建体积审计。</p>
        </section>
      </div>
      <div style={{ width: 180, flexShrink: 0 }}>
        <Anchor
          affix={false}
          items={ITEMS}
          getContainer={() => scrollBoxRef.current ?? window}
        />
      </div>
    </div>
  );
};
