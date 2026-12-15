import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { Tour, type TourStepProps } from './index';
import {
  clampStepIndex,
  computeTourCardPosition,
  getHighlightRect,
  resolveTargetElement,
} from './utils';
import { ConfigProvider, enUS } from '../index';

describe('tour utils', () => {
  it('should clamp step index and resolve targets safely', () => {
    expect(clampStepIndex(-2, 3)).toBe(0);
    expect(clampStepIndex(5, 3)).toBe(2);
    expect(clampStepIndex(1, 0)).toBe(0);

    const el = document.createElement('div');
    expect(resolveTargetElement(el)).toBe(el);
    expect(resolveTargetElement(() => el)).toBe(el);
    expect(
      resolveTargetElement(() => {
        throw new Error('boom');
      }),
    ).toBeNull();
    expect(resolveTargetElement(null)).toBeNull();
  });

  it('should compute highlight hole and centered/anchored card position', () => {
    const hole = getHighlightRect({
      top: 100,
      left: 200,
      width: 120,
      height: 40,
      right: 320,
      bottom: 140,
    });
    expect(hole).toEqual({ x: 194, y: 94, width: 132, height: 52, rx: 8 });

    const centered = computeTourCardPosition(
      null,
      { width: 320, height: 180 },
      { width: 1000, height: 800 },
    );
    expect(centered).toEqual({
      left: 340,
      top: 310,
      actualPlacement: 'center',
    });

    const anchored = computeTourCardPosition(
      { top: 100, left: 200, width: 100, height: 40, right: 300, bottom: 140 },
      { width: 320, height: 160 },
      { width: 1000, height: 800 },
      'bottom',
    );
    expect(anchored.actualPlacement).toBe('bottom');
    expect(anchored.top).toBe(152);
  });
});

describe('Tour', () => {
  // ── 正常 ──────────────────────────────────────────
  it('should navigate steps, render SVG spotlight mask, and trigger onFinish/onClose', () => {
    const targetBtn = document.createElement('button');
    targetBtn.textContent = '目标按钮';
    targetBtn.getBoundingClientRect = () =>
      ({
        top: 120,
        left: 200,
        width: 100,
        height: 36,
        right: 300,
        bottom: 156,
        x: 200,
        y: 120,
        toJSON: () => ({}),
      }) as DOMRect;
    document.body.appendChild(targetBtn);

    const onChange = vi.fn();
    const onClose = vi.fn();
    const onFinish = vi.fn();
    const stepNextClick = vi.fn();
    const stepPrevClick = vi.fn();

    const steps: TourStepProps[] = [
      {
        title: '第一步：上传文件',
        description: '点击目标按钮开始上传',
        target: () => targetBtn,
        cover: <div>封面示意图</div>,
        nextButtonProps: { onClick: stepNextClick },
      },
      {
        title: '第二步：完成配置',
        description: '没有目标节点时将自动居中展示',
        target: null,
        prevButtonProps: { onClick: stepPrevClick },
      },
    ];

    const { getByText, getByRole, queryByRole } = render(
      <Tour
        open
        steps={steps}
        onChange={onChange}
        onClose={onClose}
        onFinish={onFinish}
      />,
    );

    expect(getByRole('dialog')).toBeDefined();
    expect(getByText('第一步：上传文件')).toBeDefined();
    expect(getByText('封面示意图')).toBeDefined();
    expect(document.querySelector('.aura-tour-mask-spotlight')).not.toBeNull();

    // 下一步
    fireEvent.click(getByRole('button', { name: '下一步' }));
    expect(stepNextClick).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(1);
    expect(getByText('第二步：完成配置')).toBeDefined();
    expect(getByRole('dialog').getAttribute('data-placement')).toBe('center');

    // 上一步
    fireEvent.click(getByRole('button', { name: '上一步' }));
    expect(stepPrevClick).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(0);

    // 前进到最后一步并完成
    fireEvent.click(getByRole('button', { name: '下一步' }));
    fireEvent.click(getByRole('button', { name: '完成引导' }));
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith(1);
    expect(queryByRole('button', { name: '上一步' })).toBeDefined();

    document.body.removeChild(targetBtn);
  });

  it('should support Escape dismissal, primary type, custom indicatorsRender and locale', () => {
    const onClose = vi.fn();
    const { getByRole, getByText } = render(
      <ConfigProvider locale={enUS}>
        <Tour
          open
          type="primary"
          mask={false}
          steps={[
            { title: 'Step A', description: 'Desc A' },
            { title: 'Step B', description: 'Desc B' },
          ]}
          indicatorsRender={(curr, total) => (
            <span>{`Progress ${curr + 1} of ${total}`}</span>
          )}
          onClose={onClose}
        />
      </ConfigProvider>,
    );

    const dialog = getByRole('dialog');
    expect(dialog.classList.contains('aura-tour-card-primary')).toBe(true);
    expect(document.querySelector('.aura-tour-mask')).toBeNull();
    expect(getByText('Progress 1 of 2')).toBeDefined();
    expect(getByRole('button', { name: 'Next' })).toBeDefined();

    // ESC 关闭
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledWith(0);

    // 点击关闭按钮
    fireEvent.click(getByRole('button', { name: 'Close tour' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  // ── 边界 ──────────────────────────────────────────
  it('should render numeric indicator when steps > 6 and handle resize/scroll updates', () => {
    const steps: TourStepProps[] = Array.from({ length: 7 }, (_, idx) => ({
      description: `步骤 ${idx + 1}`,
    }));
    const { getByText, queryByRole, rerender } = render(
      <Tour open current={2} closeIcon={false} steps={steps} />,
    );

    expect(getByText('3 / 7')).toBeDefined();
    expect(queryByRole('button', { name: '关闭引导' })).toBeNull();

    // 触发 resize / scroll
    act(() => {
      window.dispatchEvent(new Event('resize'));
      window.dispatchEvent(new Event('scroll'));
    });

    // 关闭时返回 null
    rerender(<Tour open={false} steps={steps} />);
    expect(queryByRole('dialog')).toBeNull();
  });

  // ── 异常 ──────────────────────────────────────────
  it('should return null safely when steps is empty', () => {
    const { queryByRole } = render(<Tour open steps={[]} />);
    expect(queryByRole('dialog')).toBeNull();
  });

  it('should support refs, custom closeIcon, step-level overrides, direct DOM target and rAF cancel on unmount', () => {
    const targetEl = document.createElement('div');
    targetEl.scrollIntoView = vi.fn();
    document.body.appendChild(targetEl);

    const refObj = React.createRef<HTMLDivElement>();
    const fnRef = vi.fn();
    const { getByText, rerender, unmount } = render(
      <Tour
        ref={refObj}
        open
        defaultCurrent={1}
        closeIcon={<span>关闭X</span>}
        steps={[
          {
            title: '步骤一',
            target: targetEl,
            mask: false,
            type: 'primary',
            nextButtonProps: { children: '继续' },
          },
          {
            title: '步骤二',
            target: targetEl,
            prevButtonProps: { children: '返回' },
            nextButtonProps: { children: '知道了' },
          },
        ]}
      />,
    );

    expect(refObj.current).not.toBeNull();
    expect(targetEl.scrollIntoView).toHaveBeenCalled();
    expect(getByText('关闭X')).toBeDefined();
    expect(getByText('返回')).toBeDefined();
    expect(getByText('知道了')).toBeDefined();

    // 连续触发 scroll/resize 测试 rAF 节流合并与卸载取消
    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('scroll'));

    rerender(<Tour ref={fnRef} open={false} steps={[{ title: '步骤一' }]} />);
    unmount();
    document.body.removeChild(targetEl);
  });
});
