import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import React, { useRef } from 'react';
import { useDragSelect } from './useDragSelect';
import type { DragRect, DragSelectMeta } from './useDragSelect';

interface HarnessProps {
  onSelect: (rect: DragRect, meta: DragSelectMeta) => void;
  disabled?: boolean;
}

const Harness: React.FC<HarnessProps> = ({ onSelect, disabled }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const { dragging, overlayStyle, containerProps } = useDragSelect({
    containerRef: ref,
    onSelect,
    disabled,
  });
  return (
    <div
      ref={ref}
      data-testid="box"
      data-dragging={String(dragging)}
      {...containerProps}
    >
      <div data-testid="overlay" style={overlayStyle} />
    </div>
  );
};

describe('useDragSelect', () => {
  afterEach(() => {
    document.body.style.userSelect = '';
    vi.restoreAllMocks();
  });

  it('正常：左键快速拖拽（不依赖 rAF 完成）也能完整回调选区矩形', () => {
    const onSelect = vi.fn();
    const { getByTestId } = render(<Harness onSelect={onSelect} />);
    const box = getByTestId('box');
    vi.spyOn(box, 'getBoundingClientRect').mockReturnValue({
      left: 10,
      top: 20,
      right: 210,
      bottom: 220,
      width: 200,
      height: 200,
      x: 10,
      y: 20,
      toJSON: () => ({}),
    });

    fireEvent.mouseDown(box, { button: 0, clientX: 30, clientY: 50 });
    fireEvent.mouseMove(box, { clientX: 110, clientY: 90 });
    fireEvent.mouseUp(box);

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(
      { left: 20, top: 30, right: 100, bottom: 70 },
      { isDrag: true },
    );
  });

  it('边界：非左键（右键 / 中键）不触发拖拽与选区回调', () => {
    const onSelect = vi.fn();
    const { getByTestId } = render(<Harness onSelect={onSelect} />);
    const box = getByTestId('box');

    fireEvent.mouseDown(box, { button: 2, clientX: 10, clientY: 10 });
    expect(box.getAttribute('data-dragging')).toBe('false');
    fireEvent.mouseMove(box, { clientX: 80, clientY: 80 });
    fireEvent.mouseUp(box);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('边界：位移未超阈值时回调 isDrag=false', () => {
    const onSelect = vi.fn();
    const { getByTestId } = render(<Harness onSelect={onSelect} />);
    const box = getByTestId('box');

    fireEvent.mouseDown(box, { button: 0, clientX: 10, clientY: 10 });
    fireEvent.mouseMove(box, { clientX: 11, clientY: 10 });
    fireEvent.mouseUp(box);

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][1]).toEqual({ isDrag: false });
  });

  it('边界：拖拽中途 disabled 切为 true 时强制复位并释放 body.style.userSelect', () => {
    const onSelect = vi.fn();
    const { getByTestId, rerender } = render(
      <Harness onSelect={onSelect} disabled={false} />,
    );
    const box = getByTestId('box');

    fireEvent.mouseDown(box, { button: 0, clientX: 10, clientY: 10 });
    expect(box.getAttribute('data-dragging')).toBe('true');
    expect(document.body.style.userSelect).toBe('none');

    rerender(<Harness onSelect={onSelect} disabled />);
    expect(box.getAttribute('data-dragging')).toBe('false');
    expect(document.body.style.userSelect).toBe('');

    // 复位后抬起鼠标不应触发陈旧选区回调
    fireEvent.mouseUp(box);
    expect(onSelect).not.toHaveBeenCalled();
  });
});
