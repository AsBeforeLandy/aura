import React from 'react';
import { axe } from 'jest-axe';
import { describe, it, expect, vi } from 'vitest';
import {
  render,
  screen,
  waitFor,
  act,
  fireEvent,
} from '@testing-library/react';
import type { Editor as TiptapEditor } from '@tiptap/react';
import { Editor } from './index';

async function renderEditor(props: React.ComponentProps<typeof Editor>) {
  let instance: TiptapEditor | null = null;
  const result = render(
    <Editor
      {...props}
      onReady={(editor) => {
        instance = editor;
      }}
    />,
  );
  await waitFor(() => expect(instance).not.toBeNull());
  return { ...result, editor: instance as TiptapEditor | null };
}

describe('Editor', () => {
  it('渲染编辑区与默认工具栏', async () => {
    await renderEditor({ defaultValue: '<p>你好 Aura</p>' });

    expect(await screen.findByText('你好 Aura')).toBeTruthy();
    expect(screen.getByRole('toolbar')).toBeTruthy();
    expect(screen.getByLabelText('加粗')).toBeTruthy();
    expect(screen.getByLabelText('撤销')).toBeTruthy();
  });

  it('内容变更时回调 html 与统计上下文', async () => {
    const onChange = vi.fn();
    const { editor } = await renderEditor({
      defaultValue: '<p>初始</p>',
      onChange,
    });

    act(() => {
      editor?.commands.insertContent('追加内容');
    });

    // 初始化阶段编辑器自身也会派发一次事务，因此断言最后一次回调
    await waitFor(() => {
      expect(onChange.mock.calls.at(-1)?.[0]).toContain('追加内容');
    });
    const [html, context] = onChange.mock.calls.at(-1)!;
    expect(html).toContain('追加内容');
    expect(context.html).toBe(html);
    expect(context.characters).toBeGreaterThan(0);
    expect(context.json).toBeTruthy();
    expect(typeof context.text).toBe('string');
  });

  // 边界：关闭某项能力时，工具栏按钮必须同步消失（而不是只隐藏扩展）
  it('features 关闭时对应按钮不渲染', async () => {
    await renderEditor({
      defaultValue: '<p>x</p>',
      features: { bold: false, table: false },
    });

    expect(screen.queryByLabelText('加粗')).toBeNull();
    expect(screen.queryByLabelText('表格')).toBeNull();
    // 未关闭的仍然存在
    expect(screen.getByLabelText('斜体')).toBeTruthy();
  });

  // 边界：只读模式不显示工具栏，也不允许编辑
  it('readOnly 时隐藏工具栏', async () => {
    await renderEditor({ defaultValue: '<p>只读</p>', readOnly: true });
    expect(screen.queryByRole('toolbar')).toBeNull();
    expect(screen.getByText('只读')).toBeTruthy();
  });

  // 边界：受控值变化应同步进编辑器
  it('受控 value 更新后同步内容', async () => {
    const { rerender, editor } = await renderEditor({ value: '<p>第一版</p>' });

    rerender(<Editor value="<p>第二版</p>" />);

    await waitFor(() => {
      expect(editor?.getHTML()).toContain('第二版');
    });
  });

  // 异常：非法 HTML 不应让编辑器崩溃
  it('非法 HTML 不导致崩溃', async () => {
    await renderEditor({ defaultValue: '<p>未闭合<div><span' });
    expect(screen.getByRole('toolbar')).toBeTruthy();
  });

  it('英文语言包替换工具栏文案、aria-label 与默认 placeholder', async () => {
    const { container } = await renderEditor({
      defaultValue: '',
      locale: 'en-US',
    });
    expect(screen.getByLabelText('Bold')).toBeTruthy();
    expect(screen.getByLabelText('Justify')).toBeTruthy();
    expect(
      screen.getByRole('toolbar', { name: 'Editor toolbar' }),
    ).toBeTruthy();
    const emptyP = container.querySelector('p[data-placeholder]');
    expect(emptyP?.getAttribute('data-placeholder')).toBe('Start writing...');
  });

  it('透传 editorProps 至 ProseMirror 编辑区', async () => {
    const { container } = await renderEditor({
      defaultValue: '<p>props</p>',
      editorProps: {
        attributes: {
          'data-custom-editor': 'yes',
          class: 'extra-editor-cls',
        },
      },
    });
    const pm = container.querySelector('.ProseMirror');
    expect(pm?.getAttribute('data-custom-editor')).toBe('yes');
    expect(pm?.className).toContain('aura-editor__content');
    expect(pm?.className).toContain('extra-editor-cls');
  });

  it('a11y：默认编辑器无 axe 违规', async () => {
    const { container } = await renderEditor({
      defaultValue: '<p>可访问富文本</p>',
    });
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});

describe('Toolbar 交互', () => {
  it('选中文本后点击加粗，输出含 strong 标签', async () => {
    const { editor } = await renderEditor({ defaultValue: '<p>加粗我</p>' });

    act(() => editor?.commands.selectAll());
    fireEvent.click(screen.getByLabelText('加粗'));

    await waitFor(() => expect(editor?.getHTML()).toContain('<strong>'));
  });

  it('点击分割线按钮插入 hr', async () => {
    const { editor } = await renderEditor({ defaultValue: '<p>x</p>' });
    fireEvent.click(screen.getByLabelText('分割线'));
    await waitFor(() => expect(editor?.getHTML()).toContain('<hr'));
  });

  it('点击表格按钮插入表格', async () => {
    const { editor } = await renderEditor({ defaultValue: '<p>x</p>' });
    fireEvent.click(screen.getByLabelText('表格'));
    await waitFor(() => expect(editor?.getHTML()).toContain('<table'));
  });

  it('点击有序列表按钮插入 ol', async () => {
    const { editor } = await renderEditor({ defaultValue: '<p>第一项</p>' });
    fireEvent.click(screen.getByLabelText('有序列表'));
    await waitFor(() => expect(editor?.getHTML()).toContain('<ol'));
  });

  it('链接气泡可写入 href', async () => {
    const { editor } = await renderEditor({ defaultValue: '<p>链接文字</p>' });

    act(() => editor?.commands.selectAll());
    fireEvent.click(screen.getByLabelText('链接'));

    const input =
      await screen.findByPlaceholderText('输入链接地址，留空则移除链接');
    fireEvent.change(input, { target: { value: 'https://aura.dev' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() =>
      expect(editor?.getHTML()).toContain('https://aura.dev'),
    );
  });

  // 异常：空输入提交不应破坏文档
  it('链接输入为空时安全处理', async () => {
    const { editor } = await renderEditor({ defaultValue: '<p>abc</p>' });
    fireEvent.click(screen.getByLabelText('链接'));
    const input =
      await screen.findByPlaceholderText('输入链接地址，留空则移除链接');
    fireEvent.submit(input.closest('form')!);
    await waitFor(() => expect(editor?.getHTML()).toContain('abc'));
  });

  it('清除格式移除行内标记', async () => {
    const { editor } = await renderEditor({
      defaultValue: '<p><strong>粗</strong>体</p>',
    });
    act(() => editor?.commands.selectAll());
    fireEvent.click(screen.getByLabelText('清除格式'));
    await waitFor(() => expect(editor?.getHTML()).not.toContain('<strong>'));
  });

  it('图像气泡在无上传函数时只提供 URL 输入', async () => {
    await renderEditor({ defaultValue: '<p>x</p>' });
    fireEvent.click(screen.getByLabelText('图片'));
    expect(await screen.findByPlaceholderText('输入图片地址')).toBeTruthy();
    expect(screen.queryByText('上传图片')).toBeNull();
  });

  it('边界：表内点击表格按钮不再无确认删除表格，需通过删表格按钮删除', async () => {
    const { editor } = await renderEditor({ defaultValue: '<p>x</p>' });
    fireEvent.click(screen.getByLabelText('表格'));
    await waitFor(() => expect(editor?.getHTML()).toContain('<table'));

    // 再次点击顶部表格图标按钮，不应直接删表
    fireEvent.click(screen.getByLabelText('表格'));
    expect(editor?.getHTML()).toContain('<table');

    // 点击表格操作区的「删表格」按钮才删除
    fireEvent.click(screen.getByRole('button', { name: '删表格' }));
    await waitFor(() => expect(editor?.getHTML()).not.toContain('<table'));
  });

  it('无障碍：Popover 带 role=dialog / aria-expanded，支持 ESC 归还焦点与点外关闭', async () => {
    render(
      <div>
        <button type="button">外部按钮</button>
        <Editor defaultValue="<p>test</p>" />
      </div>,
    );

    const linkBtn = await screen.findByLabelText('链接');
    expect(linkBtn.getAttribute('aria-expanded')).toBe('false');
    expect(linkBtn.getAttribute('aria-haspopup')).toBe('dialog');

    fireEvent.click(linkBtn);
    expect(linkBtn.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('dialog', { name: '插入链接' })).toBeTruthy();

    // ESC 关闭并归还焦点到触发按钮
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(linkBtn);

    // 再次打开后点击外部关闭
    fireEvent.click(linkBtn);
    expect(screen.getByRole('dialog', { name: '插入链接' })).toBeTruthy();
    fireEvent.mouseDown(screen.getByRole('button', { name: '外部按钮' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('异常：图片上传失败安全提示并重置 input，编辑器销毁后上传完成不报错', async () => {
    const upload = vi.fn().mockRejectedValueOnce(new Error('network error'));
    const { container, unmount } = await renderEditor({
      defaultValue: '<p>img</p>',
      features: { image: { upload } },
    });

    fireEvent.click(screen.getByLabelText('图片'));
    // 可聚焦的上传按钮
    const uploadBtn = screen.getByRole('button', { name: '上传图片' });
    expect(uploadBtn).toBeTruthy();

    const fileInput = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const file = new File(['x'], 'a.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(fileInput.value).toBe('');

    // 第二次上传在组件卸载后才 resolve，不应抛错
    let resolveUpload!: (url: string) => void;
    upload.mockImplementationOnce(
      () =>
        new Promise<string>((resolve) => {
          resolveUpload = resolve;
        }),
    );
    fireEvent.change(fileInput, { target: { files: [file] } });
    unmount();
    await act(async () => {
      resolveUpload('https://example.com/late.png');
    });
  });
});
