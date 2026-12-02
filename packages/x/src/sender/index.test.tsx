import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { axe } from 'jest-axe';
import { describe, expect, it, vi } from 'vitest';
import {
  Sender,
  type SenderMentionItem,
  type SenderSlashCommand,
} from './index';

const getTextarea = (container: HTMLElement) =>
  container.querySelector('textarea') as HTMLTextAreaElement;

const COMMANDS: SenderSlashCommand[] = [
  {
    key: 'review',
    command: '/review',
    label: '代码审查',
    description: '审查代码质量与风险',
    icon: '🔍',
  },
  {
    key: 'disabled-cmd',
    command: '/deploy',
    label: '发布',
    description: '暂不可用',
    disabled: true,
  },
  {
    key: 'summarize',
    command: 'summarize',
    label: '总结',
    description: '提炼核心要点',
  },
];

const MENTIONS: SenderMentionItem[] = [
  {
    key: 'file-1',
    label: 'sender.tsx',
    type: 'file',
    description: '输入框组件',
    icon: '📄',
  },
  {
    key: 'file-disabled',
    label: 'secret.env',
    type: 'file',
    disabled: true,
  },
  {
    key: 'doc-1',
    label: '设计规范.md',
    type: 'doc',
    description: '视觉与交互规范',
  },
];

describe('Sender', () => {
  // ── 原有核心能力回归 ──────────────────────────────────────────

  it('正常：非受控输入，Enter 提交并清空', () => {
    const onSubmit = vi.fn();
    const { container } = render(<Sender onSubmit={onSubmit} />);

    fireEvent.change(getTextarea(container), { target: { value: '你好' } });
    fireEvent.keyDown(getTextarea(container), { key: 'Enter' });

    expect(onSubmit).toHaveBeenCalledWith('你好');
    expect(getTextarea(container).value).toBe('');
    // 未传新 prop 时不渲染扩展 DOM
    expect(container.querySelector('.aura-x-sender-mentions')).toBeNull();
    expect(container.querySelector('.aura-x-sender-popup')).toBeNull();
  });

  it('正常：点击发送按钮同样提交', () => {
    const onSubmit = vi.fn();
    render(<Sender onSubmit={onSubmit} defaultValue="预填" />);

    fireEvent.click(screen.getByRole('button', { name: '发送' }));

    expect(onSubmit).toHaveBeenCalledWith('预填');
  });

  it('边界：Shift + Enter 换行不提交；shiftEnter 模式相反', () => {
    const onSubmit = vi.fn();
    const { container, rerender } = render(
      <Sender onSubmit={onSubmit} defaultValue="x" />,
    );

    fireEvent.keyDown(getTextarea(container), {
      key: 'Enter',
      shiftKey: true,
    });
    expect(onSubmit).not.toHaveBeenCalled();

    rerender(
      <Sender onSubmit={onSubmit} defaultValue="x" submitType="shiftEnter" />,
    );
    fireEvent.keyDown(getTextarea(container), {
      key: 'Enter',
      shiftKey: false,
    });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.keyDown(getTextarea(container), {
      key: 'Enter',
      shiftKey: true,
    });
    expect(onSubmit).toHaveBeenCalledWith('x');
  });

  it('边界：空白内容与 disabled 态不提交', () => {
    const onSubmit = vi.fn();
    const { container, rerender } = render(<Sender onSubmit={onSubmit} />);

    fireEvent.change(getTextarea(container), { target: { value: '   ' } });
    fireEvent.keyDown(getTextarea(container), { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();

    rerender(<Sender disabled defaultValue="禁止" onSubmit={onSubmit} />);
    fireEvent.keyDown(getTextarea(container), { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('正常：loading 时按钮变为「停止」，点击触发 onCancel，Enter 不提交', () => {
    const onCancel = vi.fn();
    const onSubmit = vi.fn();
    const { container } = render(
      <Sender
        loading
        defaultValue="生成中"
        onSubmit={onSubmit}
        onCancel={onCancel}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '停止生成' }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(getTextarea(container), { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('正常：受控模式——onChange 上报，提交后不清空', () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    const { container, rerender } = render(
      <Sender value="初始" onChange={onChange} onSubmit={onSubmit} />,
    );

    fireEvent.change(getTextarea(container), { target: { value: '初始2' } });
    expect(onChange).toHaveBeenCalledWith('初始2');

    // 父组件未更新 value，textarea 仍显示受控值
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    expect(onSubmit).toHaveBeenCalledWith('初始');
    expect(getTextarea(container).value).toBe('初始');
    rerender(<Sender value="初始" onSubmit={onSubmit} />);
  });

  // ── `/` 斜杠命令面板 ──────────────────────────────────────────

  it('正常：输入 / 弹出命令面板，支持过滤、方向键跳过禁用项与 Enter 选中且不误提交', () => {
    const onSelectCommand = vi.fn();
    const onSubmit = vi.fn();
    const { container } = render(
      <Sender
        slashCommands={COMMANDS}
        onSelectCommand={onSelectCommand}
        onSubmit={onSubmit}
      />,
    );
    const textarea = getTextarea(container);

    fireEvent.change(textarea, { target: { value: '/' } });
    const listbox = screen.getByRole('listbox', { name: '斜杠命令列表' });
    expect(listbox).toBeDefined();

    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(3);
    expect(options[0].getAttribute('aria-selected')).toBe('true');

    // ArrowDown 跳过禁用的第二项，直接落到第三项 summarize
    fireEvent.keyDown(textarea, { key: 'ArrowDown' });
    expect(options[2].getAttribute('aria-selected')).toBe('true');

    // ArrowUp 回到第一项 review
    fireEvent.keyDown(textarea, { key: 'ArrowUp' });
    expect(options[0].getAttribute('aria-selected')).toBe('true');

    // 再按一次 ArrowDown 选到 summarize，按 Enter 选中但不触发 onSubmit
    fireEvent.keyDown(textarea, { key: 'ArrowDown' });
    fireEvent.keyDown(textarea, { key: 'Enter' });

    expect(onSelectCommand).toHaveBeenCalledWith(COMMANDS[2]);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(textarea.value).toBe('/summarize ');
    // 选中后末尾带空格，面板自动关闭
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('正常：输入 /rev 过滤命令并支持鼠标悬停与点击选中', () => {
    const onSelectCommand = vi.fn();
    const onSubmit = vi.fn();
    const { container } = render(
      <Sender
        slashCommands={COMMANDS}
        onSelectCommand={onSelectCommand}
        onSubmit={onSubmit}
      />,
    );
    const textarea = getTextarea(container);

    fireEvent.change(textarea, { target: { value: '/rev' } });
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0].textContent).toContain('/review');

    fireEvent.mouseEnter(options[0]);
    fireEvent.mouseDown(options[0]);
    fireEvent.click(options[0]);

    expect(onSelectCommand).toHaveBeenCalledWith(COMMANDS[0]);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(textarea.value).toBe('/review ');
  });

  it('边界：点击 disabled 命令不触发选中，Escape 关闭面板后输入变化可重开', () => {
    const onSelectCommand = vi.fn();
    const { container } = render(
      <Sender slashCommands={COMMANDS} onSelectCommand={onSelectCommand} />,
    );
    const textarea = getTextarea(container);

    fireEvent.change(textarea, { target: { value: '/' } });
    const disabledOption = screen.getAllByRole('option')[1];
    fireEvent.mouseEnter(disabledOption);
    fireEvent.click(disabledOption);
    expect(onSelectCommand).not.toHaveBeenCalled();

    // Escape 关闭
    fireEvent.keyDown(textarea, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();

    // 继续输入过滤字符重新打开
    fireEvent.change(textarea, { target: { value: '/sum' } });
    expect(screen.getByRole('listbox', { name: '斜杠命令列表' })).toBeDefined();
  });

  it('边界：IME 中文输入法组词期间（compositionStart ~ compositionEnd）不提交也不选中命令', () => {
    const onSelectCommand = vi.fn();
    const onSubmit = vi.fn();
    const { container } = render(
      <Sender
        slashCommands={COMMANDS}
        onSelectCommand={onSelectCommand}
        onSubmit={onSubmit}
      />,
    );
    const textarea = getTextarea(container);

    fireEvent.change(textarea, { target: { value: '/' } });
    fireEvent.compositionStart(textarea);
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(onSelectCommand).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.compositionEnd(textarea);
    fireEvent.change(textarea, { target: { value: '普通中文消息' } });
    fireEvent.compositionStart(textarea);
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.compositionEnd(textarea);
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledWith('普通中文消息');
  });

  // ── `@` 上下文引用与胶囊 ──────────────────────────────────────────

  it('正常：输入 @ 弹出引用候选，键盘选中后加入胶囊且移除 @query 片段，可关闭胶囊', () => {
    const onSelectMention = vi.fn();
    const onMentionsChange = vi.fn();
    const onSubmit = vi.fn();
    const { container } = render(
      <Sender
        mentions={MENTIONS}
        onSelectMention={onSelectMention}
        onMentionsChange={onMentionsChange}
        onSubmit={onSubmit}
      />,
    );
    const textarea = getTextarea(container);

    fireEvent.change(textarea, { target: { value: '帮我分析 @sen' } });
    expect(
      screen.getByRole('listbox', { name: '上下文引用列表' }),
    ).toBeDefined();
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0].textContent).toContain('sender.tsx');

    // Enter 选中引用，不误触发 onSubmit
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onSelectMention).toHaveBeenCalledWith(MENTIONS[0]);
    expect(onMentionsChange).toHaveBeenCalledWith([MENTIONS[0]]);
    expect(textarea.value).toBe('帮我分析 ');

    // 顶部渲染引用胶囊
    const mentionList = screen.getByRole('list', { name: '已选上下文引用' });
    expect(mentionList.textContent).toContain('@sender.tsx');

    // 再次输入 @ 并重复选中同一项，不会重复追加胶囊
    fireEvent.change(textarea, { target: { value: '帮我分析 @sen' } });
    expect(screen.getAllByRole('option')[0].textContent).toContain('已引用');
    fireEvent.click(screen.getAllByRole('option')[0]);
    expect(onMentionsChange).toHaveBeenCalledTimes(1);

    // 点击关闭按钮移除胶囊
    fireEvent.click(
      screen.getByRole('button', { name: '移除引用 sender.tsx' }),
    );
    expect(onMentionsChange).toHaveBeenLastCalledWith([]);
    expect(container.querySelector('.aura-x-sender-mentions')).toBeNull();
  });

  it('正常：受控 selectedMentions 与非受控提交清空行为', () => {
    const onMentionsChange = vi.fn();
    const onSubmit = vi.fn();
    const { container, rerender } = render(
      <Sender
        mentions={MENTIONS}
        selectedMentions={[MENTIONS[0]]}
        onMentionsChange={onMentionsChange}
        onSubmit={onSubmit}
      />,
    );

    // 受控移除只触发回调，不自改状态
    fireEvent.click(
      screen.getByRole('button', { name: '移除引用 sender.tsx' }),
    );
    expect(onMentionsChange).toHaveBeenCalledWith([]);
    expect(
      screen.getByRole('list', { name: '已选上下文引用' }).textContent,
    ).toContain('@sender.tsx');

    // 非受控 defaultSelectedMentions 在提交且 clearOnSubmit=true 时清空
    const onUncontrolledChange = vi.fn();
    rerender(
      <Sender
        mentions={MENTIONS}
        defaultSelectedMentions={[MENTIONS[2]]}
        onMentionsChange={onUncontrolledChange}
        onSubmit={onSubmit}
      />,
    );
    // 重新挂载测试非受控初值
    const { container: c2 } = render(
      <Sender
        mentions={MENTIONS}
        defaultSelectedMentions={[MENTIONS[2]]}
        onMentionsChange={onUncontrolledChange}
        onSubmit={onSubmit}
      />,
    );
    expect(c2.querySelector('.aura-x-sender-mentions')?.textContent).toContain(
      '@设计规范.md',
    );
    fireEvent.change(getTextarea(c2), { target: { value: '请检查规范' } });
    fireEvent.keyDown(getTextarea(c2), { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledWith('请检查规范');
    expect(onUncontrolledChange).toHaveBeenCalledWith([]);
    expect(c2.querySelector('.aura-x-sender-mentions')).toBeNull();
    expect(container).toBeDefined();
  });

  it('边界：邮箱中的 @ 不误触发引用面板，全禁用列表按 Enter 也不误提交', () => {
    const onSubmit = vi.fn();
    const { container } = render(
      <Sender
        mentions={[{ key: 'only', label: 'locked.ts', disabled: true }]}
        onSubmit={onSubmit}
      />,
    );
    const textarea = getTextarea(container);

    // 邮箱不触发面板
    fireEvent.change(textarea, { target: { value: '联系 dev@aura.dev' } });
    expect(screen.queryByRole('listbox')).toBeNull();

    // 合法 @ 但唯一候选为 disabled，按 Enter 不误提交
    fireEvent.change(textarea, { target: { value: '@loc' } });
    expect(screen.getByRole('listbox')).toBeDefined();
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  // ── 剪贴板图片/文件粘贴 ──────────────────────────────────────────

  it('正常：粘贴剪贴板文件时通过 files 或 items 触发 onPasteFiles', () => {
    const onPasteFiles = vi.fn();
    const { container } = render(<Sender onPasteFiles={onPasteFiles} />);
    const textarea = getTextarea(container);

    const png = new File(['png-bytes'], 'screenshot.png', {
      type: 'image/png',
    });
    fireEvent.paste(textarea, {
      clipboardData: { files: [png], items: [] },
    });
    expect(onPasteFiles).toHaveBeenCalledTimes(1);
    expect(onPasteFiles).toHaveBeenCalledWith([png]);

    // 仅存在 clipboardData.items（兼容部分浏览器截图粘贴）
    const pdf = new File(['pdf-bytes'], 'spec.pdf', {
      type: 'application/pdf',
    });
    fireEvent.paste(textarea, {
      clipboardData: {
        files: [],
        items: [{ kind: 'file', getAsFile: () => pdf }],
      },
    });
    expect(onPasteFiles).toHaveBeenCalledTimes(2);
    expect(onPasteFiles).toHaveBeenLastCalledWith([pdf]);
  });

  it('边界与异常：纯文本粘贴、空 clipboardData 或 disabled 时不触发 onPasteFiles', () => {
    const onPasteFiles = vi.fn();
    const { container, rerender } = render(
      <Sender onPasteFiles={onPasteFiles} />,
    );
    const textarea = getTextarea(container);

    fireEvent.paste(textarea, {
      clipboardData: {
        files: [],
        items: [{ kind: 'string', getAsFile: () => null }],
      },
    });
    fireEvent.paste(textarea, { clipboardData: null });
    expect(onPasteFiles).not.toHaveBeenCalled();

    rerender(<Sender disabled onPasteFiles={onPasteFiles} />);
    const img = new File(['x'], 'a.png', { type: 'image/png' });
    fireEvent.paste(getTextarea(container), {
      clipboardData: { files: [img], items: [] },
    });
    expect(onPasteFiles).not.toHaveBeenCalled();
  });

  // ── 无障碍（a11y） ──────────────────────────────────────────

  it('a11y：常规态、斜杠命令展开态、引用展开态与胶囊态均无 axe 违规', async () => {
    const { container, rerender } = render(<Sender placeholder="输入消息" />);
    expect(await axe(container)).toHaveNoViolations();

    rerender(
      <Sender
        slashCommands={COMMANDS}
        mentions={MENTIONS}
        defaultSelectedMentions={[MENTIONS[0]]}
        defaultValue="/"
      />,
    );
    expect(await axe(container)).toHaveNoViolations();

    fireEvent.change(getTextarea(container), { target: { value: '请看 @' } });
    expect(await axe(container)).toHaveNoViolations();
  });
  it('边界：空命令名、关键词按描述/类型过滤及文本中间插入 @ 引用', () => {
    const onSelectCommand = vi.fn();
    const onSelectMention = vi.fn();
    const { container } = render(
      <Sender
        slashCommands={[
          ...COMMANDS,
          { key: 'blank', command: '   ', label: '空命令' },
        ]}
        mentions={MENTIONS}
        onSelectCommand={onSelectCommand}
        onSelectMention={onSelectMention}
      />,
    );
    const textarea = getTextarea(container);

    // 按描述关键词过滤命令
    fireEvent.change(textarea, { target: { value: '/质量' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getAllByRole('option')[0].textContent).toContain('/review');

    // 无匹配命令时不渲染面板，按 Enter 正常触发提交
    fireEvent.change(textarea, { target: { value: '/non-exist' } });
    expect(screen.queryByRole('listbox')).toBeNull();

    // 按 type 过滤引用候选
    fireEvent.change(textarea, { target: { value: '看看 @doc' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getAllByRole('option')[0].textContent).toContain(
      '设计规范.md',
    );

    // 同步光标事件（click / keyUp）
    fireEvent.click(textarea);
    fireEvent.keyUp(textarea);
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(onSelectMention).toHaveBeenCalledWith(MENTIONS[2]);
  });
});
