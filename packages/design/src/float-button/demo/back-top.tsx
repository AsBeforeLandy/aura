import React, { useRef } from 'react';
import { FloatButton } from '@aura-react-comp/design';

/** 监听局部滚动容器并平滑回到顶部。 */
export default () => {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  return (
    <div style={{ position: 'relative' }}>
      <div
        ref={scrollRef}
        style={{
          height: 220,
          overflowY: 'auto',
          padding: 16,
          border: '1px solid var(--aura-border)',
          borderRadius: 10,
        }}
      >
        <p style={{ marginTop: 0 }}>
          向下滚动超过 120px 后右下角出现回到顶部按钮：
        </p>
        {Array.from({ length: 14 }, (_, idx) => (
          <p key={idx} style={{ margin: '12px 0' }}>
            第 {idx + 1} 段示例正文内容 —— Aura 悬浮回到顶部演示区域
          </p>
        ))}
      </div>

      <FloatButton.BackTop
        visibilityHeight={120}
        target={() => scrollRef.current ?? window}
        tooltip="返回顶部"
        style={{ position: 'absolute', insetInlineEnd: 16, insetBlockEnd: 16 }}
      />
    </div>
  );
};
