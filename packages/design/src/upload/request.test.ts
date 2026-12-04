import { describe, it, expect, vi, afterEach } from 'vitest';
import { requestUpload } from './request';

class MockXHR {
  static lastInstance: MockXHR | null = null;
  status = 200;
  withCredentials = false;
  method = '';
  url = '';
  headers: Record<string, string> = {};
  body: FormData | null = null;
  upload: { onprogress: ((e: ProgressEvent) => void) | null } = {
    onprogress: null,
  };
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor() {
    MockXHR.lastInstance = this;
  }

  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }

  setRequestHeader(key: string, value: string) {
    this.headers[key] = value;
  }

  send(body: FormData) {
    this.body = body;
  }
}

describe('requestUpload', () => {
  const OriginalXHR = globalThis.XMLHttpRequest;

  afterEach(() => {
    globalThis.XMLHttpRequest = OriginalXHR;
    MockXHR.lastInstance = null;
  });

  it('应透传 name/data/headers/withCredentials 并触发 xhr.upload.onprogress 进度回调', async () => {
    globalThis.XMLHttpRequest = MockXHR as unknown as typeof XMLHttpRequest;
    const onProgress = vi.fn();
    const file = new File(['abc'], 'demo.txt', { type: 'text/plain' });

    const promise = requestUpload({
      file,
      action: '/api/upload',
      name: 'attachment',
      data: { biz: 'profile' },
      headers: { Authorization: 'Bearer 123' },
      withCredentials: true,
      onProgress,
    });

    const xhr = MockXHR.lastInstance!;
    expect(xhr.method).toBe('POST');
    expect(xhr.url).toBe('/api/upload');
    expect(xhr.withCredentials).toBe(true);
    expect(xhr.headers.Authorization).toBe('Bearer 123');
    expect(xhr.body?.get('biz')).toBe('profile');
    expect(xhr.body?.get('attachment')).toBeInstanceOf(File);

    xhr.upload.onprogress?.({
      lengthComputable: true,
      loaded: 50,
      total: 100,
    } as ProgressEvent);
    expect(onProgress).toHaveBeenCalledWith({
      percent: 50,
      loaded: 50,
      total: 100,
    });

    xhr.status = 201;
    xhr.onload?.();
    await expect(promise).resolves.toBe(xhr);
  });

  it('非 2xx 状态或网络错误时应 reject', async () => {
    globalThis.XMLHttpRequest = MockXHR as unknown as typeof XMLHttpRequest;
    const file = new File(['abc'], 'err.txt', { type: 'text/plain' });

    const p1 = requestUpload({ file, action: '/api/upload' });
    const xhr1 = MockXHR.lastInstance!;
    xhr1.status = 500;
    xhr1.onload?.();
    await expect(p1).rejects.toBe(xhr1);

    const p2 = requestUpload({ file, action: '/api/upload' });
    const xhr2 = MockXHR.lastInstance!;
    xhr2.onerror?.();
    await expect(p2).rejects.toBe(xhr2);
  });
});
