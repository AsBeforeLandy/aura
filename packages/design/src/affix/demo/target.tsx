import React, { useRef } from 'react';
import { Affix, Button } from '@aura-react-comp/design';

/** 指定局部滚动容器内的固钉 */
export default () => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  return (
    <div
      ref={containerRef}
      style={{
        height: 180,
        overflowY: 'auto',
        padding: 16,
        border: '1px solid var(--aura-border)',
        borderRadius: 'var(--aura-radius-md)',
        background: 'var(--aura-bg-secondary)',
      }}
    >
      <div style={{ height: 420, paddingTop: 48 }}>
        <Affix offsetTop={12} target={() => containerRef.current}>
          <Button variant="primary" size="sm">
            固定在局部滚动容器顶部
          </Button>
        </Affix>
        <p style={{ marginTop: 24, color: 'var(--aura-text-secondary)' }}>
          向下滚动该容器区域，按钮将相对容器顶部 12px 固定显示。
        </p>
      </div>
    </div>
  );
};
