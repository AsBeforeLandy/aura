import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { axe } from 'jest-axe';
import { describe, expect, it, vi } from 'vitest';
import { Folder } from './index';
import type { FolderRef, FolderTreeData } from './index';

const TREE: FolderTreeData[] = [
  {
    title: 'src',
    path: 'src',
    children: [
      { title: 'index.ts', path: 'index.ts', content: 'export const a = 1;' },
      { title: 'Bubble.tsx', path: 'Bubble.tsx', content: 'const Bubble = 1;' },
    ],
  },
  { title: 'README.md', path: 'README.md', content: '# hello' },
];

describe('Folder', () => {
  it('正常：默认展开全部文件夹，渲染目录标题与树节点', () => {
    render(<Folder treeData={TREE} directoryTitle="示例项目" />);

    expect(screen.getByText('示例项目')).toBeDefined();
    expect(screen.getByRole('tree', { name: '文件树' })).toBeDefined();
    expect(screen.getAllByRole('treeitem')).toHaveLength(4);

    const folder = screen.getByRole('treeitem', { name: 'src' });
    expect(folder.getAttribute('aria-expanded')).toBe('true');
    expect(folder.getAttribute('aria-level')).toBe('1');
    expect(
      screen
        .getByRole('treeitem', { name: 'index.ts' })
        .getAttribute('aria-level'),
    ).toBe('2');
  });

  it('正常：点击文件选中并预览内容，回调收到 path/name/content', () => {
    const onSelectedFileChange = vi.fn();
    const onFileClick = vi.fn();
    const { container } = render(
      <Folder
        treeData={TREE}
        onSelectedFileChange={onSelectedFileChange}
        onFileClick={onFileClick}
      />,
    );

    fireEvent.click(screen.getByRole('treeitem', { name: 'index.ts' }));

    expect(onSelectedFileChange).toHaveBeenCalledWith({
      path: ['src', 'index.ts'],
      name: 'index.ts',
      content: 'export const a = 1;',
    });
    expect(onFileClick).toHaveBeenCalledWith(
      'src/index.ts',
      'export const a = 1;',
    );
    expect(
      screen
        .getByRole('treeitem', { name: 'index.ts' })
        .getAttribute('aria-selected'),
    ).toBe('true');
    // 语法高亮会把代码切成多个 token 元素，故按容器整体文本断言
    expect(
      container.querySelector('.aura-x-folder-preview-body')?.textContent,
    ).toContain('export const a = 1;');
    // 预览区标题为文件名
    expect(
      screen.getByText('index.ts', {
        selector: '.aura-x-folder-preview-title',
      }),
    ).toBeDefined();
  });

  it('正常：点击文件夹展开 / 收起并触发回调', () => {
    const onExpandedPathsChange = vi.fn();
    const onFolderClick = vi.fn();
    render(
      <Folder
        treeData={TREE}
        onExpandedPathsChange={onExpandedPathsChange}
        onFolderClick={onFolderClick}
      />,
    );

    const folder = screen.getByRole('treeitem', { name: 'src' });
    fireEvent.click(folder);

    expect(onFolderClick).toHaveBeenCalledWith('src');
    expect(onExpandedPathsChange).toHaveBeenCalledWith([]);
    expect(folder.getAttribute('aria-expanded')).toBe('false');
    // 收起后子节点不再渲染
    expect(screen.queryByRole('treeitem', { name: 'index.ts' })).toBeNull();
  });

  it('正常：键盘 Enter 激活、← / → 收起展开', () => {
    render(<Folder treeData={TREE} />);

    const folder = screen.getByRole('treeitem', { name: 'src' });
    fireEvent.keyDown(folder, { key: 'ArrowLeft' });
    expect(folder.getAttribute('aria-expanded')).toBe('false');

    fireEvent.keyDown(folder, { key: 'ArrowRight' });
    expect(folder.getAttribute('aria-expanded')).toBe('true');

    fireEvent.keyDown(screen.getByRole('treeitem', { name: 'README.md' }), {
      key: 'Enter',
    });
    expect(
      screen
        .getByRole('treeitem', { name: 'README.md' })
        .getAttribute('aria-selected'),
    ).toBe('true');
  });

  it('正常：ref 暴露不可变的 getNode / updateNode / deleteNode / addNode', () => {
    const ref = React.createRef<FolderRef>();
    render(<Folder ref={ref} treeData={TREE} />);

    expect(ref.current?.getNode(['src', 'index.ts'])?.title).toBe('index.ts');
    expect(ref.current?.getNode(['nope'])).toBeUndefined();

    const renamed = ref.current!.updateNode(['src', 'index.ts'], {
      title: 'main.ts',
    });
    expect(ref.current?.getNode(['src', 'index.ts'])?.title).toBe('index.ts');
    expect(renamed.find((n) => n.path === 'src')?.children?.[0].title).toBe(
      'main.ts',
    );

    const removed = ref.current!.deleteNode(['src', 'index.ts']);
    expect(removed.find((n) => n.path === 'src')?.children).toHaveLength(1);

    const added = ref.current!.addNode(['src'], {
      title: 'new.ts',
      path: 'new.ts',
      content: '',
    });
    expect(added.find((n) => n.path === 'src')?.children).toHaveLength(3);
  });

  it('边界：默认收起（defaultExpandAll=false）时子节点不渲染', () => {
    render(<Folder treeData={TREE} defaultExpandAll={false} />);

    expect(
      screen
        .getByRole('treeitem', { name: 'src' })
        .getAttribute('aria-expanded'),
    ).toBe('false');
    expect(screen.getAllByRole('treeitem')).toHaveLength(2);
  });

  it('边界：defaultExpandedPaths 指定展开项', () => {
    render(<Folder treeData={TREE} defaultExpandedPaths={['src']} />);

    expect(
      screen
        .getByRole('treeitem', { name: 'src' })
        .getAttribute('aria-expanded'),
    ).toBe('true');
  });

  it('边界：受控 selectedFile 不随点击变化，但回调仍触发', () => {
    const onSelectedFileChange = vi.fn();
    render(
      <Folder
        treeData={TREE}
        selectedFile={[]}
        onSelectedFileChange={onSelectedFileChange}
      />,
    );

    fireEvent.click(screen.getByRole('treeitem', { name: 'README.md' }));

    expect(onSelectedFileChange).toHaveBeenCalledTimes(1);
    expect(
      screen
        .getByRole('treeitem', { name: 'README.md' })
        .getAttribute('aria-selected'),
    ).toBe('false');
  });

  it('边界：selectable=false 时点击不触发选择回调', () => {
    const onSelectedFileChange = vi.fn();
    render(
      <Folder
        treeData={TREE}
        selectable={false}
        onSelectedFileChange={onSelectedFileChange}
      />,
    );

    fireEvent.click(screen.getByRole('treeitem', { name: 'README.md' }));
    expect(onSelectedFileChange).not.toHaveBeenCalled();
  });

  it('边界：treeData 为空时展示空状态，emptyRender=false 则不展示', () => {
    const { container } = render(<Folder treeData={[]} />);
    expect(screen.getByText('暂无文件')).toBeDefined();
    expect(container.querySelector('[role="tree"]')).toBeNull();

    const { container: none } = render(
      <Folder treeData={[]} emptyRender={false} />,
    );
    expect(none.textContent).not.toContain('暂无文件');

    render(<Folder treeData={[]} emptyRender="拖入文件" />);
    expect(screen.getAllByText('拖入文件').length).toBeGreaterThan(0);
  });

  it('边界：未选中时预览区展示默认占位；选中文件夹展示条目数', () => {
    render(<Folder treeData={TREE} />);
    expect(screen.getByText('请选择一个文件')).toBeDefined();

    fireEvent.click(screen.getByRole('treeitem', { name: 'src' }));
    expect(screen.getByText('文件夹 · 2 项')).toBeDefined();
  });

  it('边界：directoryTitle=false 不渲染标题，previewTitle 可自定义', () => {
    const { container } = render(
      <Folder treeData={TREE} directoryTitle={false} previewTitle="预览区" />,
    );

    expect(
      container.querySelector('.aura-x-folder-directory-title'),
    ).toBeNull();
    expect(screen.getByText('预览区')).toBeDefined();
  });

  it('边界：previewRender 覆盖默认预览', () => {
    render(
      <Folder
        treeData={TREE}
        defaultSelectedFile={['README.md']}
        previewRender={(file, info) => (
          <div>
            <span>自定义：{file.language}</span>
            {info.originNode}
          </div>
        )}
      />,
    );

    expect(screen.getByText('自定义：markdown')).toBeDefined();
  });

  it('边界：directoryIcons 按目录与扩展名匹配，false 时不渲染图标', () => {
    const { container: custom } = render(
      <Folder
        treeData={TREE}
        directoryIcons={{ directory: '📁', tsx: '⚛️' }}
      />,
    );
    expect(custom.textContent).toContain('📁');
    expect(custom.textContent).toContain('⚛️');

    const { container: none } = render(
      <Folder treeData={TREE} directoryIcons={false} />,
    );
    expect(none.querySelector('.aura-x-folder-node-icon svg')).toBeNull();
  });

  it('正常：右键触发 onRightClick，打开菜单并执行 onClick 后自动关闭', async () => {
    const onRightClick = vi.fn();
    const onRename = vi.fn();
    render(
      <Folder
        treeData={TREE}
        onRightClick={onRightClick}
        contextMenu={[
          {
            key: 'rename',
            label: '重命名',
            icon: <span data-testid="rename-icon">✎</span>,
            onClick: onRename,
          },
        ]}
      />,
    );

    const node = screen.getByRole('treeitem', { name: 'README.md' });
    fireEvent.contextMenu(node, { clientX: 120, clientY: 80 });

    expect(onRightClick).toHaveBeenCalledTimes(1);
    expect(onRightClick.mock.calls[0][0].node.title).toBe('README.md');

    const menu = await screen.findByRole('menu');
    expect(menu).toBeDefined();
    expect(screen.getByTestId('rename-icon')).toBeDefined();

    const renameItem = screen.getByRole('menuitem', { name: '重命名' });
    fireEvent.click(renameItem);

    expect(onRename).toHaveBeenCalledTimes(1);
    expect(onRename.mock.calls[0][0].key).toBe('rename');
    expect(onRename.mock.calls[0][0].keyPath).toEqual(['rename']);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('边界：右键菜单支持 disabled、danger、divider，点击 disabled 不触发回调且不关闭', async () => {
    const onCopy = vi.fn();
    const onDelete = vi.fn();
    render(
      <Folder
        treeData={TREE}
        contextMenu={[
          { key: 'copy', label: '复制路径', disabled: true, onClick: onCopy },
          { type: 'divider', dashed: true },
          null,
          { key: 'delete', label: '删除文件', danger: true, onClick: onDelete },
        ]}
      />,
    );

    fireEvent.contextMenu(screen.getByRole('treeitem', { name: 'README.md' }));

    const menu = await screen.findByRole('menu');
    const copyItem = screen.getByRole('menuitem', { name: '复制路径' });
    const deleteItem = screen.getByRole('menuitem', { name: '删除文件' });
    const separator = screen.getByRole('separator');

    expect(copyItem.hasAttribute('disabled')).toBe(true);
    expect(copyItem.getAttribute('aria-disabled')).toBe('true');
    expect(deleteItem.className).toContain('aura-x-folder-menu-item--danger');
    expect(separator.className).toContain('aura-x-folder-menu-divider--dashed');

    fireEvent.click(copyItem);
    expect(onCopy).not.toHaveBeenCalled();
    expect(screen.getByRole('menu')).toBe(menu);

    fireEvent.click(deleteItem);
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('正常：右键菜单支持键盘上下巡航（跳过 disabled 与 divider）、Home/End 与 Enter 执行', async () => {
    const onOpen = vi.fn();
    const onRename = vi.fn();
    const onDelete = vi.fn();
    render(
      <Folder
        treeData={TREE}
        contextMenu={[
          { key: 'open', label: '打开', onClick: onOpen },
          { key: 'locked', label: '锁定项', disabled: true },
          { type: 'divider' },
          { key: 'rename', label: '重命名', onClick: onRename },
          { key: 'delete', label: '删除', danger: true, onClick: onDelete },
        ]}
      />,
    );

    fireEvent.contextMenu(screen.getByRole('treeitem', { name: 'README.md' }));

    const menu = await screen.findByRole('menu');
    const openItem = screen.getByRole('menuitem', { name: '打开' });
    const renameItem = screen.getByRole('menuitem', { name: '重命名' });
    const deleteItem = screen.getByRole('menuitem', { name: '删除' });

    // 打开时自动聚焦首个可用项
    expect(document.activeElement).toBe(openItem);

    // ArrowDown 跳过禁用项与分隔线，落到重命名
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(renameItem);

    // End 跳至最后可用项（删除）
    fireEvent.keyDown(menu, { key: 'End' });
    expect(document.activeElement).toBe(deleteItem);

    // ArrowDown 循环回到首项（打开）
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(openItem);

    // ArrowUp 逆向循环到最后一项（删除）
    fireEvent.keyDown(menu, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(deleteItem);

    // Home 回到首项，再 ArrowDown 选中重命名并按 Enter 触发
    fireEvent.keyDown(menu, { key: 'Home' });
    expect(document.activeElement).toBe(openItem);
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    fireEvent.keyDown(menu, { key: 'Enter' });

    expect(onRename).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('边界：按 Escape 与点击外部均可关闭右键菜单', async () => {
    render(
      <div>
        <button type="button">外部区域</button>
        <Folder
          treeData={TREE}
          contextMenu={[{ key: 'rename', label: '重命名' }]}
        />
      </div>,
    );

    const node = screen.getByRole('treeitem', { name: 'README.md' });
    fireEvent.contextMenu(node);
    expect(await screen.findByRole('menu')).toBeDefined();

    // ESC 关闭并归还焦点
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();

    // 再次打开后点击外部关闭
    fireEvent.contextMenu(node);
    expect(await screen.findByRole('menu')).toBeDefined();
    fireEvent.mouseDown(screen.getByRole('button', { name: '外部区域' }));
    expect(screen.queryByRole('menu')).toBeNull();

    // 菜单容器内按 Tab 与窗口 resize 均可关闭
    fireEvent.contextMenu(node);
    const tabMenu = await screen.findByRole('menu');
    fireEvent.keyDown(tabMenu, { key: 'Tab' });
    expect(screen.queryByRole('menu')).toBeNull();

    fireEvent.contextMenu(node);
    const escMenu = await screen.findByRole('menu');
    fireEvent.contextMenu(escMenu);
    fireEvent.keyDown(escMenu, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();

    fireEvent.contextMenu(node);
    expect(await screen.findByRole('menu')).toBeDefined();
    fireEvent(window, new Event('resize'));
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('边界：全部菜单项均禁用时聚焦 menu 容器自身，方向键不报错且可按 Esc 关闭', async () => {
    render(
      <Folder
        treeData={TREE}
        contextMenu={[{ key: 'only', label: '不可用操作', disabled: true }]}
      />,
    );

    fireEvent.contextMenu(screen.getByRole('treeitem', { name: 'README.md' }));
    const menu = await screen.findByRole('menu');
    expect(document.activeElement).toBe(menu);

    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(menu);

    fireEvent.keyDown(menu, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('边界：节点级 contextMenu 优先于全局配置，支持函数返回与 false 禁用', async () => {
    const customTree: FolderTreeData[] = [
      {
        title: 'disabled.ts',
        path: 'disabled.ts',
        contextMenu: false,
      },
      {
        title: 'custom.ts',
        path: 'custom.ts',
        contextMenu: (key) => [{ key: 'custom', label: `节点菜单:${key}` }],
      },
      {
        title: 'global.ts',
        path: 'global.ts',
      },
    ];

    render(
      <Folder
        treeData={customTree}
        contextMenu={(node, key) => [
          { key: 'global', label: `全局:${node.title}:${key}` },
        ]}
      />,
    );

    // 节点级 false 禁用右键菜单
    fireEvent.contextMenu(
      screen.getByRole('treeitem', { name: 'disabled.ts' }),
    );
    expect(screen.queryByRole('menu')).toBeNull();

    // 节点级函数优先于全局函数
    fireEvent.contextMenu(screen.getByRole('treeitem', { name: 'custom.ts' }));
    expect(
      await screen.findByRole('menuitem', { name: '节点菜单:custom.ts' }),
    ).toBeDefined();

    // 未配置节点级时回退到全局函数
    fireEvent.contextMenu(screen.getByRole('treeitem', { name: 'global.ts' }));
    expect(
      await screen.findByRole('menuitem', {
        name: '全局:global.ts:global.ts',
      }),
    ).toBeDefined();
  });

  it('边界：贴近视口右下角打开右键菜单时防溢出夹紧定位，且暗色作用域透传 data-theme', async () => {
    const originalInnerWidth = window.innerWidth;
    const originalInnerHeight = window.innerHeight;
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: 300,
    });
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      value: 200,
    });

    const rectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({
        width: 160,
        height: 100,
        top: 0,
        left: 0,
        right: 160,
        bottom: 100,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      });

    try {
      render(
        <div data-theme="dark">
          <Folder
            treeData={TREE}
            contextMenu={[{ key: 'a', label: '操作项' }]}
          />
        </div>,
      );

      fireEvent.contextMenu(
        screen.getByRole('treeitem', { name: 'README.md' }),
        { clientX: 280, clientY: 180 },
      );

      const menu = await screen.findByRole('menu');
      expect(menu.getAttribute('data-theme')).toBe('dark');
      // 300 - 160 - 8 = 132, 200 - 100 - 8 = 92
      expect(menu.style.left).toBe('132px');
      expect(menu.style.top).toBe('92px');
    } finally {
      rectSpy.mockRestore();
      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        value: originalInnerWidth,
      });
      Object.defineProperty(window, 'innerHeight', {
        configurable: true,
        value: originalInnerHeight,
      });
    }
  });

  it('异常：fileContentService 加载中显示 loading，完成后展示内容', async () => {
    let resolveIt: (value: string) => void = () => {};
    const service = {
      loadFileContent: vi.fn(
        () =>
          new Promise<string>((resolve) => {
            resolveIt = resolve;
          }),
      ),
    };
    const { container } = render(
      <Folder
        treeData={[{ title: 'a.ts', path: 'a.ts' }]}
        defaultSelectedFile={['a.ts']}
        fileContentService={service}
      />,
    );

    expect(container.querySelector('.aura-x-folder-loading')).not.toBeNull();
    expect(service.loadFileContent).toHaveBeenCalledWith('a.ts');

    resolveIt('const fromService = true;');
    await waitFor(() => {
      expect(
        container.querySelector('.aura-x-folder-preview-body')?.textContent,
      ).toContain('const fromService = true;');
    });
  });

  it('异常：fileContentService 失败时展示错误，不白屏', async () => {
    const service = {
      loadFileContent: vi.fn(() => Promise.reject(new Error('读取失败：404'))),
    };
    render(
      <Folder
        treeData={[{ title: 'a.ts', path: 'a.ts' }]}
        defaultSelectedFile={['a.ts']}
        fileContentService={service}
      />,
    );

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('读取失败：404');
  });

  it('正常：支持 directoryTreeWidth 并向后兼容 directoryTreeWith', () => {
    const { container, rerender } = render(
      <Folder treeData={TREE} directoryTreeWidth={320} />,
    );
    expect(
      (container.querySelector('.aura-x-folder-directory') as HTMLElement).style
        .width,
    ).toBe('320px');

    rerender(<Folder treeData={TREE} directoryTreeWith="40%" />);
    expect(
      (container.querySelector('.aura-x-folder-directory') as HTMLElement).style
        .width,
    ).toBe('40%');
  });

  it('正常：WAI-ARIA roving tabIndex 与 ArrowUp/ArrowDown/Home/End 键盘导航', () => {
    render(<Folder treeData={TREE} />);

    const items = screen.getAllByRole('treeitem');
    // 仅首个可聚焦节点 tabIndex=0，其余为 -1
    expect(items.map((el) => el.getAttribute('tabindex'))).toEqual([
      '0',
      '-1',
      '-1',
      '-1',
    ]);

    items[0].focus();
    fireEvent.keyDown(items[0], { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[1]);
    expect(items[1].getAttribute('tabindex')).toBe('0');
    expect(items[0].getAttribute('tabindex')).toBe('-1');

    fireEvent.keyDown(items[1], { key: 'End' });
    expect(document.activeElement).toBe(items[3]);

    fireEvent.keyDown(items[3], { key: 'ArrowUp' });
    expect(document.activeElement).toBe(items[2]);

    fireEvent.keyDown(items[2], { key: 'Home' });
    expect(document.activeElement).toBe(items[0]);
  });

  it('边界：父组件重建 treeData 引用时 fileContentService 不重复拉取', async () => {
    const service = {
      loadFileContent: vi.fn(async () => 'loaded content'),
    };
    const { rerender } = render(
      <Folder
        treeData={[{ title: 'a.ts', path: 'a.ts' }]}
        defaultSelectedFile={['a.ts']}
        fileContentService={service}
      />,
    );

    await waitFor(() =>
      expect(service.loadFileContent).toHaveBeenCalledTimes(1),
    );

    // 重建 treeData 引用但选中节点 key 与 content 不变
    rerender(
      <Folder
        treeData={[{ title: 'a.ts', path: 'a.ts' }]}
        defaultSelectedFile={['a.ts']}
        fileContentService={service}
      />,
    );
    expect(service.loadFileContent).toHaveBeenCalledTimes(1);
  });

  it('a11y：常规用法与展开右键菜单均无 axe 违规', async () => {
    const { container } = render(
      <Folder
        treeData={TREE}
        defaultSelectedFile={['src', 'index.ts']}
        contextMenu={[
          { key: 'rename', label: '重命名' },
          { type: 'divider' },
          { key: 'delete', label: '删除', danger: true },
        ]}
      />,
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();

    fireEvent.contextMenu(screen.getByRole('treeitem', { name: 'README.md' }));
    const menu = await screen.findByRole('menu');
    const menuResults = await axe(menu);
    expect(menuResults).toHaveNoViolations();
  });
});
