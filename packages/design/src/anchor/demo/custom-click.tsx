import React, { useState } from 'react';
import { Anchor, type AnchorLinkItemProps } from '@aura-react-comp/design';

const ITEMS: AnchorLinkItemProps[] = [
  { key: 'step-1', href: '#custom-step-1', title: '需求评审' },
  { key: 'step-2', href: '#custom-step-2', title: '方案设计' },
  { key: 'step-3', href: '#custom-step-3', title: '联调上线' },
];

/** 拦截点击事件与自定义高亮偏移 */
export default () => {
  const [selected, setSelected] = useState('#custom-step-1');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Anchor
        affix
        offsetTop={16}
        replace
        items={ITEMS}
        getCurrentAnchor={() => selected}
        onClick={(e, link) => {
          e.preventDefault();
          setSelected(link.href);
        }}
      />
      <div style={{ fontSize: 13, color: 'var(--aura-text-secondary)' }}>
        当前受控选中锚点：<code>{selected}</code>
      </div>
    </div>
  );
};
