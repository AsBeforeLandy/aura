import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { Upload } from './index';
import type { UploadFile, CustomRequestOptions } from './index';
import { requestUpload } from './request';
import { FormDisabledContext } from '../form/disabledContext';

// 真实上传走 XHR，单测中 mock 掉网络层，只断言参数与状态流转
vi.mock('./request', () => ({ requestUpload: vi.fn() }));
const mockedRequestUpload = vi.mocked(requestUpload);

const makeFile = () => new File(['hello'], 'hello.txt', { type: 'text/plain' });

/** 模拟用户通过文件选择框选文件 */
function selectFile(container: HTMLElement) {
  const input = container.querySelector('input[type="file"]')!;
  Object.defineProperty(input, 'files', { value: [makeFile()] });
  fireEvent.change(input);
}

const okResponse = { status: 200 } as XMLHttpRequest;
const failResponse = { status: 500 } as XMLHttpRequest;

const UploadComponent = Upload as unknown as React.FC<any> & { Dragger: any };

if (typeof window !== 'undefined' && !window.URL.createObjectURL) {
  window.URL.createObjectURL = () => 'mock-url';
  window.URL.revokeObjectURL = () => {};
}

describe('Upload', () => {
  it('应该正确渲染上传组件', () => {
    const { container } = render(<UploadComponent />);
    expect(container.querySelector('.aura-upload')).toBeDefined();
    expect(screen.getByText('点击上传')).toBeDefined();
  });

  it('点击触发按钮应打开文件选择', () => {
    const { container } = render(<UploadComponent />);
    const trigger = container.querySelector(
      '.aura-upload-trigger',
    ) as HTMLButtonElement;
    const input = container.querySelector(
      '.aura-upload-input',
    ) as HTMLInputElement;
    const clickSpy = vi.spyOn(input, 'click');
    fireEvent.click(trigger);
    expect(clickSpy).toHaveBeenCalled();
  });

  it('应该展示文件列表', async () => {
    const { container } = render(<UploadComponent />);
    const input = container.querySelector(
      '.aura-upload-input',
    ) as HTMLInputElement;

    const file = new File(['hello'], 'test.txt', { type: 'text/plain' });
    Object.defineProperty(input, 'files', {
      value: [file],
      configurable: true,
    });

    fireEvent.change(input);
    await waitFor(() => {
      expect(screen.getByText('test.txt')).toBeDefined();
    });
  });

  it('应该能删除文件', async () => {
    const { container } = render(<UploadComponent />);
    const input = container.querySelector(
      '.aura-upload-input',
    ) as HTMLInputElement;

    const file = new File(['hello'], 'remove-me.txt', { type: 'text/plain' });
    Object.defineProperty(input, 'files', {
      value: [file],
      configurable: true,
    });

    fireEvent.change(input);

    await waitFor(() => {
      expect(screen.getByText('remove-me.txt')).toBeDefined();
    });

    // hover 文件项使删除按钮可见
    const fileItem = container.querySelector(
      '.aura-upload-file',
    ) as HTMLElement;
    const removeBtn = fileItem.querySelector(
      '.aura-upload-file-remove',
    ) as HTMLButtonElement;
    fireEvent.click(removeBtn);

    expect(screen.queryByText('remove-me.txt')).toBeNull();
  });

  it('disabled 状态下不可点击', () => {
    const { container } = render(<UploadComponent disabled />);
    const wrapper = container.querySelector('.aura-upload') as HTMLElement;
    expect(wrapper.classList.contains('aura-upload-disabled')).toBe(true);

    const trigger = container.querySelector(
      '.aura-upload-trigger',
    ) as HTMLButtonElement;
    expect(trigger.disabled).toBe(true);
  });

  it('应该支持 listType 切换', () => {
    const { container, unmount } = render(
      <UploadComponent listType="picture-card" />,
    );
    const wrapper = container.querySelector('.aura-upload') as HTMLElement;
    expect(wrapper.classList.contains('aura-upload-picture-card')).toBe(true);
    unmount();

    const { container: c2 } = render(<UploadComponent listType="picture" />);
    const wrapper2 = c2.querySelector('.aura-upload') as HTMLElement;
    expect(wrapper2.classList.contains('aura-upload-picture')).toBe(true);
  });

  it('应该触发 onChange 回调', async () => {
    const onChange = vi.fn();
    const { container } = render(<UploadComponent onChange={onChange} />);
    const input = container.querySelector(
      '.aura-upload-input',
    ) as HTMLInputElement;

    const file = new File(['hello'], 'callback.txt', { type: 'text/plain' });
    Object.defineProperty(input, 'files', {
      value: [file],
      configurable: true,
    });

    fireEvent.change(input);

    await waitFor(() => {
      expect(onChange).toHaveBeenCalled();
      expect(onChange.mock.calls[0][0].length).toBeGreaterThan(0);
    });
  });

  it('应该支持 Dragger 子组件', () => {
    const { container } = render(<UploadComponent.Dragger />);
    expect(container.querySelector('.aura-upload-dragger')).toBeDefined();
    expect(screen.getByText('将文件拖拽到此区域上传')).toBeDefined();
  });

  it('应该应用自定义 className 和 style', () => {
    const { container } = render(
      <UploadComponent className="custom-upload" style={{ marginTop: 20 }} />,
    );
    const wrapper = container.querySelector('.aura-upload') as HTMLElement;
    expect(wrapper.classList.contains('custom-upload')).toBe(true);
    expect((wrapper as HTMLElement).style.marginTop).toBe('20px');
  });
});

describe('真实上传（配置 action / headers）', () => {
  beforeEach(() => {
    mockedRequestUpload.mockReset();
  });

  it('配置 action 后选择文件会发起上传请求，成功后置为 done', async () => {
    mockedRequestUpload.mockResolvedValueOnce(okResponse);
    const { container } = render(<Upload action="/api/upload" />);
    selectFile(container);

    expect(mockedRequestUpload).toHaveBeenCalledTimes(1);
    const arg = mockedRequestUpload.mock.calls[0][0];
    expect(arg.action).toBe('/api/upload');
    expect(arg.file).toBeInstanceOf(File);
    expect(arg.file.name).toBe('hello.txt');

    await waitFor(() => {
      const item = container.querySelector('.aura-upload-file')!;
      expect(item.classList.contains('aura-upload-file-done')).toBe(true);
    });
  });

  it('上传失败（非 2xx）时状态置为 error', async () => {
    mockedRequestUpload.mockRejectedValueOnce(failResponse);
    const { container } = render(<Upload action="/api/upload" />);
    selectFile(container);

    await waitFor(() => {
      const item = container.querySelector('.aura-upload-file')!;
      expect(item.classList.contains('aura-upload-file-error')).toBe(true);
    });
  });

  it('headers 会随请求原样透传', () => {
    mockedRequestUpload.mockResolvedValueOnce(okResponse);
    const { container } = render(
      <Upload action="/api/upload" headers={{ 'X-Token': 'abc' }} />,
    );
    selectFile(container);

    expect(mockedRequestUpload.mock.calls[0][0].headers).toEqual({
      'X-Token': 'abc',
    });
  });

  it('beforeUpload 返回 false 时不发起上传请求', () => {
    const { container } = render(
      <Upload action="/api/upload" beforeUpload={() => false} />,
    );
    selectFile(container);

    expect(mockedRequestUpload).not.toHaveBeenCalled();
    expect(container.querySelector('.aura-upload-file')).toBeNull();
  });

  it('未配置 action 时保持本地模拟流程，不发真实请求', () => {
    const { container } = render(<Upload />);
    selectFile(container);

    expect(mockedRequestUpload).not.toHaveBeenCalled();
    // 文件已进入列表且处于上传中
    const item = container.querySelector('.aura-upload-file')!;
    expect(item.classList.contains('aura-upload-file-uploading')).toBe(true);
  });

  it('Dragger 同样支持 action 真实上传', () => {
    mockedRequestUpload.mockResolvedValueOnce(okResponse);
    const { container } = render(
      <UploadComponent.Dragger action="/api/upload" />,
    );
    selectFile(container);

    expect(mockedRequestUpload).toHaveBeenCalledTimes(1);
    expect(mockedRequestUpload.mock.calls[0][0].action).toBe('/api/upload');
  });
});

describe('Dragger 自定义内容', () => {
  it('children 应替换默认拖拽区内容', () => {
    render(
      <UploadComponent.Dragger>
        <div>自定义拖拽区内容</div>
      </UploadComponent.Dragger>,
    );
    expect(screen.getByText('自定义拖拽区内容')).toBeDefined();
    expect(screen.queryByText('将文件拖拽到此区域上传')).toBeNull();
  });

  it('未传 children 时保持默认拖拽区内容', () => {
    render(<UploadComponent.Dragger />);
    expect(screen.getByText('将文件拖拽到此区域上传')).toBeDefined();
  });
});

describe('受控 fileList 与上传编排', () => {
  const existingFile: UploadFile = {
    uid: 'init-1',
    name: '已有文件.pdf',
    status: 'done',
  };

  it('defaultFileList 应该回显已有文件（编辑页回显）', () => {
    render(<UploadComponent defaultFileList={[existingFile]} />);
    expect(screen.getByText('已有文件.pdf')).toBeDefined();
  });

  it('受控 fileList：选择文件只回调 onChange，渲染以受控值为准', () => {
    const onChange = vi.fn();
    const { container } = render(
      <UploadComponent fileList={[existingFile]} onChange={onChange} />,
    );
    selectFile(container);

    // 回调里给出了合并后的新列表（受控值 + 新文件）
    expect(onChange).toHaveBeenCalledTimes(1);
    const nextList = onChange.mock.calls[0][0] as UploadFile[];
    expect(nextList).toHaveLength(2);
    expect(nextList[0].uid).toBe('init-1');

    // 组件不自改状态：未更新的受控值仍只渲染原文件
    expect(screen.getByText('已有文件.pdf')).toBeDefined();
    expect(screen.queryByText('hello.txt')).toBeNull();
  });

  it('受控 fileList：调用方同步 onChange 的列表后渲染随之更新', () => {
    function Controlled() {
      const [list, setList] = React.useState<UploadFile[]>([existingFile]);
      return <UploadComponent fileList={list} onChange={setList} />;
    }
    const { container } = render(<Controlled />);
    selectFile(container);

    return waitFor(() => {
      expect(screen.getByText('hello.txt')).toBeDefined();
    });
  });

  it('maxCount 超出名额的文件被丢弃', () => {
    const onChange = vi.fn();
    const { container } = render(
      <UploadComponent
        maxCount={2}
        defaultFileList={[existingFile]}
        onChange={onChange}
      />,
    );
    const input = container.querySelector('input[type="file"]')!;
    Object.defineProperty(input, 'files', {
      value: [makeFile(), makeFile(), makeFile()],
    });
    fireEvent.change(input);

    const nextList = onChange.mock.calls[0][0] as UploadFile[];
    expect(nextList).toHaveLength(2);
    expect(nextList[0].uid).toBe('init-1');
  });

  it('maxCount=1 时新选择的文件直接替换', () => {
    const onChange = vi.fn();
    const { container } = render(
      <UploadComponent
        maxCount={1}
        defaultFileList={[existingFile]}
        onChange={onChange}
      />,
    );
    selectFile(container);

    const nextList = onChange.mock.calls[0][0] as UploadFile[];
    expect(nextList).toHaveLength(1);
    expect(nextList[0].name).toBe('hello.txt');
  });

  it('customRequest 接管上传并通过 onSuccess / onError 回报状态', async () => {
    // 模块 mock 的调用历史跨用例残留，先清空再断言「未被调用」
    mockedRequestUpload.mockClear();
    const customRequest = vi.fn((opts: CustomRequestOptions) => {
      opts.onSuccess();
    });
    const { container } = render(
      <UploadComponent
        action="/should-not-be-used"
        customRequest={customRequest}
      />,
    );
    selectFile(container);

    await waitFor(() => {
      const item = container.querySelector('.aura-upload-file-done');
      expect(item).not.toBeNull();
    });
    expect(customRequest).toHaveBeenCalledTimes(1);
    expect(customRequest.mock.calls[0][0].file).toBeInstanceOf(File);
    expect(mockedRequestUpload).not.toHaveBeenCalled();
  });

  it('customRequest 的 onError 置为 error', async () => {
    const customRequest = vi.fn((opts: CustomRequestOptions) => {
      opts.onError(new Error('网络错误'));
    });
    const { container } = render(
      <UploadComponent customRequest={customRequest} />,
    );
    selectFile(container);

    await waitFor(() => {
      expect(container.querySelector('.aura-upload-file-error')).not.toBeNull();
    });
  });

  it('onRemove 返回 false 阻止移除', async () => {
    const onRemove = vi.fn(() => false);
    const { container } = render(
      <UploadComponent defaultFileList={[existingFile]} onRemove={onRemove} />,
    );
    fireEvent.click(container.querySelector('.aura-upload-file-remove')!);

    await waitFor(() => {
      expect(onRemove).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByText('已有文件.pdf')).toBeDefined();
  });

  it('点击文件名触发 onPreview', () => {
    const onPreview = vi.fn();
    render(
      <UploadComponent
        defaultFileList={[existingFile]}
        onPreview={onPreview}
      />,
    );
    fireEvent.click(screen.getByText('已有文件.pdf'));
    expect(onPreview).toHaveBeenCalledWith(existingFile);
  });

  it('受控并发多文件上传时 patchFile 不互相覆写，且展示上传进度条', async () => {
    const handlers: CustomRequestOptions[] = [];
    function ControlledConcurrent() {
      const [list, setList] = React.useState<UploadFile[]>([]);
      return (
        <Upload
          multiple
          fileList={list}
          onChange={setList}
          customRequest={(opts) => {
            handlers.push(opts);
          }}
        />
      );
    }

    const { container } = render(<ControlledConcurrent />);
    const input = container.querySelector('input[type="file"]')!;
    const f1 = new File(['1'], 'a.txt', { type: 'text/plain' });
    const f2 = new File(['2'], 'b.txt', { type: 'text/plain' });
    Object.defineProperty(input, 'files', { value: [f1, f2] });
    fireEvent.change(input);

    await waitFor(() => {
      expect(handlers.length).toBe(2);
    });

    // 同一 tick 并发推进进度与完成两个文件
    handlers[0].onProgress?.({ percent: 45 });
    await waitFor(() => {
      const bar = container.querySelector('[role="progressbar"]');
      expect(bar?.getAttribute('aria-valuenow')).toBe('45');
    });

    handlers[0].onSuccess();
    handlers[1].onSuccess();

    await waitFor(() => {
      expect(container.querySelectorAll('.aura-upload-file-done').length).toBe(
        2,
      );
    });
  });

  it('beforeUpload 返回新 File 时应上传替换后的文件，删除和卸载时回收 objectURL', async () => {
    const revokeSpy = vi
      .spyOn(window.URL, 'revokeObjectURL')
      .mockImplementation(() => {});
    const createSpy = vi
      .spyOn(window.URL, 'createObjectURL')
      .mockReturnValue('blob:mock-1');

    mockedRequestUpload.mockResolvedValueOnce(okResponse);
    const transformed = new File(['new'], 'compressed.txt', {
      type: 'text/plain',
    });

    const { container, unmount } = render(
      <Upload
        action="/api/upload"
        name="avatar"
        data={{ token: 't1' }}
        withCredentials
        beforeUpload={async () => transformed}
      />,
    );
    selectFile(container);

    await waitFor(() => {
      expect(screen.getByText('compressed.txt')).toBeDefined();
    });
    expect(mockedRequestUpload.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        file: transformed,
        name: 'avatar',
        data: { token: 't1' },
        withCredentials: true,
      }),
    );

    const removeBtn = container.querySelector('.aura-upload-file-remove')!;
    fireEvent.click(removeBtn);
    await waitFor(() => {
      expect(revokeSpy).toHaveBeenCalledWith('blob:mock-1');
    });

    unmount();
    createSpy.mockRestore();
    revokeSpy.mockRestore();
  });

  it('支持 children 自定义触发器、Dragger 键盘触发、disabled 禁止删除与 FormDisabledContext', () => {
    const onRemove = vi.fn();
    const { container, unmount } = render(
      <Upload defaultFileList={[existingFile]} disabled onRemove={onRemove}>
        <button type="button">自定义按钮</button>
      </Upload>,
    );
    expect(screen.getByText('自定义按钮')).toBeDefined();
    const removeBtn = container.querySelector(
      '.aura-upload-file-remove',
    ) as HTMLButtonElement;
    expect(removeBtn.disabled).toBe(true);
    fireEvent.click(removeBtn);
    expect(onRemove).not.toHaveBeenCalled();
    unmount();

    const { container: draggerContainer, unmount: unmountDragger } = render(
      <Upload.Dragger />,
    );
    const input = draggerContainer.querySelector(
      '.aura-upload-input',
    ) as HTMLInputElement;
    const clickSpy = vi.spyOn(input, 'click');
    const area = draggerContainer.querySelector('.aura-upload-dragger-area')!;
    fireEvent.keyDown(area, { key: 'Enter' });
    fireEvent.keyDown(area, { key: ' ' });
    expect(clickSpy).toHaveBeenCalledTimes(2);
    unmountDragger();

    const { container: formDisabledContainer } = render(
      <FormDisabledContext.Provider value={true}>
        <Upload />
      </FormDisabledContext.Provider>,
    );
    expect(
      formDisabledContainer
        .querySelector('.aura-upload')
        ?.classList.contains('aura-upload-disabled'),
    ).toBe(true);
  });
});
