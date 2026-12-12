import React, { useRef } from 'react';
import { Anchor, type AnchorLinkItemProps } from '@aura-react-comp/design';

const ITEMS: AnchorLinkItemProps[] = [
  { key: 'intro', href: '#anchor-h-intro', title: '产品简介' },
  { key: 'specs', href: '#anchor-h-specs', title: '规格参数' },
  { key: 'faq', href: '#anchor-h-faq', title: '常见问题' },
];

/** 水平横向锚点导航 */
export default () => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  return (
    <div>
      <Anchor
        direction="horizontal"
        affix={false}
        items={ITEMS}
        getContainer={() => containerRef.current ?? window}
      />
      <div
        ref={containerRef}
        style={{
          marginTop: 12,
          height: 180,
          overflowY: 'auto',
          padding: 16,
          border: '1px solid var(--aura-border)',
          borderRadius: 'var(--aura-radius-md)',
        }}
      >
        <div id="anchor-h-intro" style={{ minHeight: 150 }}>
          <h4>产品简介</h4>
          <p>水平模式适用于顶部吸顶导航栏与详情页分类跳转。</p>
        </div>
        <div id="anchor-h-specs" style={{ minHeight: 150 }}>
          <h4>规格参数</h4>
          <p>提供清晰的底部指示条，实时标识当前激活分段。</p>
        </div>
        <div id="anchor-h-faq" style={{ minHeight: 160 }}>
          <h4>常见问题</h4>
          <p>支持点击平滑滚动并同步更新当前激活状态。</p>
        </div>
      </div>
    </div>
  );
};
