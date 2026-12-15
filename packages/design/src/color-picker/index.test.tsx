import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { ColorPicker, parseColor, formatColor } from './index';
import {
  buildAlphaTrackGradient,
  buildHueTrackGradient,
  buildSaturationPanelBackground,
  clamp,
  hsbToRgb,
  rgbToHsb,
  toCssColor,
} from './utils';
import { ConfigProvider, enUS } from '../index';
import { FormItemStatusContext } from '../form/statusContext';

describe('color-picker utils', () => {
  it('should parse and format HEX / RGB / HSB colors accurately', () => {
    const shortHex = parseColor('#f0a');
    expect(shortHex).toMatchObject({ r: 255, g: 0, b: 170, a: 1 });
    expect(formatColor(shortHex, 'hex')).toBe('#ff00aa');
    expect(formatColor(shortHex, 'rgb')).toBe('rgb(255, 0, 170)');
    expect(formatColor(shortHex, 'hsb')).toMatch(/^hsb\(/);

    const alphaShort = parseColor('#f0a8');
    expect(alphaShort?.a).toBeCloseTo(0.53, 1);
    expect(formatColor(alphaShort, 'hex', true)).toBe('#ff00aa87');
    expect(formatColor(alphaShort, 'rgb', true)).toContain('rgba(255, 0, 170,');
    expect(formatColor(alphaShort, 'hsb', true)).toContain('hsba(');

    const fullHexAlpha = parseColor('#7c3aed80');
    expect(fullHexAlpha?.r).toBe(124);
    expect(fullHexAlpha?.a).toBeCloseTo(0.5, 1);

    const parsedRgb = parseColor('rgba(16, 185, 129, 0.5)');
    expect(parsedRgb).toMatchObject({ r: 16, g: 185, b: 129, a: 0.5 });

    const parsedHsb = parseColor('hsba(260, 75%, 90%, 0.8)');
    expect(parsedHsb).toMatchObject({ h: 260, s: 75, v: 90, a: 0.8 });
  });

  it('should cover all 6 hue sectors in hsbToRgb and rgbToHsb', () => {
    const sectors = [0, 60, 120, 180, 240, 300];
    sectors.forEach((h) => {
      const rgb = hsbToRgb(h, 100, 100);
      const back = rgbToHsb(rgb.r, rgb.g, rgb.b);
      expect(back.h).toBe(h);
    });
    expect(rgbToHsb(0, 0, 0)).toEqual({ h: 0, s: 0, v: 0 });
    expect(rgbToHsb(255, 0, 100).h).toBeGreaterThan(300);
    expect(clamp(Number.NaN, 0, 100)).toBe(0);
    expect(buildHueTrackGradient()).toContain('linear-gradient');
    expect(buildSaturationPanelBackground(120).backgroundColor).toBe(
      'rgb(0, 255, 0)',
    );
    expect(buildAlphaTrackGradient(parseColor('#7c3aed')!)).toContain(
      'rgba(124, 58, 237, 0)',
    );
  });

  it('should return null / empty string for invalid inputs', () => {
    expect(parseColor('')).toBeNull();
    expect(parseColor(null)).toBeNull();
    expect(parseColor('not-a-color')).toBeNull();
    expect(parseColor('rgb(a, b, c)')).toBeNull();
    expect(parseColor('hsb(x, y, z)')).toBeNull();
    expect(formatColor(null)).toBe('');
    expect(formatColor('invalid')).toBe('');
    expect(toCssColor(null)).toBe('');
  });
});

describe('ColorPicker', () => {
  // ── 正常 ──────────────────────────────────────────
  it('should render with default color and open panel on click', () => {
    const { getByRole, queryByRole } = render(<ColorPicker showText />);
    const trigger = getByRole('button', { name: '选择颜色' });
    expect(trigger.textContent).toContain('#7c3aed');
    expect(queryByRole('dialog')).toBeNull();

    fireEvent.click(trigger);
    expect(getByRole('dialog', { name: '颜色选择面板' })).toBeDefined();

    // 点击外部关闭
    fireEvent.mouseDown(document.body);
    expect(queryByRole('dialog')).toBeNull();
  });

  it('should support presets, hue/alpha sliders, hex input and saturation board', () => {
    const handleChange = vi.fn();
    const { getByRole, getByLabelText } = render(
      <ColorPicker
        defaultOpen
        disabledAlpha={false}
        format="rgb"
        onChange={handleChange}
        presets={[
          { label: '品牌色', colors: ['#7c3aed', '#2563eb', 'invalid-color'] },
        ]}
      />,
    );

    // 点击推荐色
    fireEvent.click(getByRole('button', { name: '#2563eb' }));
    expect(handleChange).toHaveBeenLastCalledWith(
      '#2563eb',
      'rgb(37, 99, 235)',
    );

    // 拖动色相与透明度滑条
    fireEvent.change(getByLabelText('Hue'), { target: { value: '180' } });
    fireEvent.change(getByLabelText('Alpha'), { target: { value: '50' } });
    expect(handleChange).toHaveBeenLastCalledWith(
      expect.stringMatching(/^#[0-9a-f]{8}$/),
      expect.stringContaining('rgba('),
    );

    // 键盘微调二维画板
    const board = getByRole('slider', { name: '颜色选择面板' });
    fireEvent.keyDown(board, { key: 'ArrowRight' });
    fireEvent.keyDown(board, { key: 'ArrowLeft', shiftKey: true });
    fireEvent.keyDown(board, { key: 'ArrowUp' });
    fireEvent.keyDown(board, { key: 'ArrowDown' });
    fireEvent.keyDown(board, { key: 'Tab' });

    // 鼠标拖拽二维画板
    fireEvent.mouseDown(board, { clientX: 50, clientY: 50 });
    fireEvent.mouseMove(document, { clientX: 120, clientY: 60 });
    fireEvent.mouseUp(document, { clientX: 140, clientY: 70 });

    // HEX 输入框提交与非法回滚
    const hexInput = getByLabelText('HEX 色值') as HTMLInputElement;
    fireEvent.focus(hexInput);
    fireEvent.change(hexInput, { target: { value: '#10b981' } });
    fireEvent.keyDown(hexInput, { key: 'Enter' });
    expect(handleChange).toHaveBeenLastCalledWith(
      '#10b981',
      'rgb(16, 185, 129)',
    );

    fireEvent.change(hexInput, { target: { value: 'oops' } });
    fireEvent.blur(hexInput);
    expect(hexInput.value).toBe('#10b981');
  });

  it('should support controlled value, showText renderer and allowClear', () => {
    const handleChange = vi.fn();
    const { getAllByRole, getByText } = render(
      <ColorPicker
        value="#10b981"
        allowClear
        defaultOpen
        showText={(color) => `当前: ${color}`}
        onChange={handleChange}
      />,
    );
    expect(getByText('当前: #10b981')).toBeDefined();

    // 触发器旁与面板内的清空按钮均可触发清空
    const clearButtons = getAllByRole('button', { name: '清空' });
    expect(clearButtons.length).toBe(2);
    fireEvent.click(clearButtons[0]);
    fireEvent.click(clearButtons[1]);
    expect(handleChange).toHaveBeenCalledWith('', '');
  });

  // ── 边界 ──────────────────────────────────────────
  it('should support hover trigger, Escape close, sizes, locale and form status', () => {
    vi.useFakeTimers();
    const handleOpenChange = vi.fn();
    const { container, getByRole, queryByRole } = render(
      <ConfigProvider locale={enUS} size="sm">
        <FormItemStatusContext.Provider value={{ status: 'error' }}>
          <ColorPicker
            trigger="hover"
            onOpenChange={handleOpenChange}
            className="custom-cp"
            style={{ margin: 4 }}
          />
        </FormItemStatusContext.Provider>
      </ConfigProvider>,
    );

    const root = container.querySelector('.aura-color-picker') as HTMLElement;
    expect(root.classList.contains('aura-color-picker-sm')).toBe(true);
    expect(root.classList.contains('aura-color-picker-error')).toBe(true);
    expect(root.classList.contains('custom-cp')).toBe(true);

    fireEvent.mouseEnter(root);
    expect(getByRole('dialog', { name: 'Color picker panel' })).toBeDefined();

    fireEvent.mouseLeave(root);
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(queryByRole('dialog')).toBeNull();

    // Escape 关闭
    fireEvent.mouseEnter(root);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(queryByRole('dialog')).toBeNull();

    vi.useRealTimers();
  });

  it('should respect disabled state and controlled open', () => {
    const handleOpenChange = vi.fn();
    const { getByRole, queryByRole, rerender } = render(
      <ColorPicker disabled onOpenChange={handleOpenChange} />,
    );
    const trigger = getByRole('button', { name: '选择颜色' });
    fireEvent.click(trigger);
    expect(queryByRole('dialog')).toBeNull();
    expect(handleOpenChange).not.toHaveBeenCalled();

    rerender(<ColorPicker open={false} onOpenChange={handleOpenChange} />);
    fireEvent.click(getByRole('button', { name: '选择颜色' }));
    expect(handleOpenChange).toHaveBeenCalledWith(true);
    expect(queryByRole('dialog')).toBeNull();
  });

  // ── 异常 ──────────────────────────────────────────
  it('should not crash on invalid value or clearing via empty hex input', () => {
    const handleChange = vi.fn();
    const popupHost = document.createElement('div');
    document.body.appendChild(popupHost);
    const refObj = React.createRef<HTMLDivElement>();
    const { getByLabelText, getByRole } = render(
      <ColorPicker
        ref={refObj}
        defaultValue={null}
        allowClear
        defaultOpen
        showText
        presets={[{ label: '', colors: ['#ffffff', '#000000'] }]}
        getPopupContainer={() => popupHost}
        onChange={handleChange}
      />,
    );
    expect(refObj.current).not.toBeNull();
    // 灰阶颜色（s=0）选中后保留上次色相
    fireEvent.click(getByRole('button', { name: '#ffffff' }));
    expect(handleChange).toHaveBeenCalledWith('#ffffff', '#ffffff');

    const hexInput = getByLabelText('HEX 色值');
    fireEvent.change(hexInput, { target: { value: '' } });
    fireEvent.blur(hexInput);
    expect(handleChange).toHaveBeenLastCalledWith('', '');
    document.body.removeChild(popupHost);
  });

  it('should handle hover on panel, function ref and rAF throttling during drag', () => {
    vi.useFakeTimers();
    const fnRef = vi.fn();
    const { container, getByRole, unmount } = render(
      <ColorPicker ref={fnRef} trigger="hover" defaultValue="#7c3aed" />,
    );
    expect(fnRef).toHaveBeenCalled();
    const root = container.querySelector('.aura-color-picker') as HTMLElement;
    fireEvent.mouseEnter(root);
    const dialog = getByRole('dialog');
    fireEvent.mouseLeave(root);
    // 鼠标移入面板取消关闭定时器
    fireEvent.mouseEnter(dialog);
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(getByRole('dialog')).toBeDefined();

    // 快速连续拖拽触发 rAF 合帧与卸载清理
    const board = getByRole('slider', { name: '颜色选择面板' });
    fireEvent.mouseDown(board, { clientX: 20, clientY: 20 });
    fireEvent.mouseMove(document, { clientX: 60, clientY: 40 });
    fireEvent.mouseMove(document, { clientX: 80, clientY: 50 });
    fireEvent.mouseUp(document, { clientX: 90, clientY: 60 });
    unmount();
    vi.useRealTimers();
  });
});
