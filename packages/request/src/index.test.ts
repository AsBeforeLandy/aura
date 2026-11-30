import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request, {
  RequestError,
  del,
  get,
  patch,
  post,
  put,
  request as namedRequest,
  setRequestDefaults,
} from './index';

/** 构造最小可用的 fetch Response 替身（不依赖运行环境是否提供 Response 构造器） */
function mockResponse(
  body: unknown,
  init: { ok?: boolean; status?: number; statusText?: string } = {},
) {
  const { ok = true, status = 200, statusText = 'OK' } = init;
  return {
    ok,
    status,
    statusText,
    json: vi.fn(async () => body),
    text: vi.fn(async () => String(body)),
    blob: vi.fn(async () => ({ kind: 'blob', body })),
    arrayBuffer: vi.fn(async () => ({ kind: 'arrayBuffer', body })),
  };
}

const DEFAULTS = {
  baseURL: '',
  timeout: 10000,
  credentials: 'same-origin' as RequestCredentials,
  responseType: 'json' as const,
};

describe('@aura-react-comp/request', () => {
  let fetchMock: ReturnType<
    typeof vi.fn<[url: string, init: RequestInit], Promise<unknown>>
  >;

  beforeEach(() => {
    fetchMock = vi.fn<[url: string, init: RequestInit], Promise<unknown>>(
      async () => mockResponse({ code: 0 }),
    );
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    // 全局默认配置是模块级可变状态，逐条用例复位，避免相互污染
    setRequestDefaults({
      ...DEFAULTS,
      beforeRequest: undefined,
      afterResponse: undefined,
    });
  });

  // ---- 正常 ----
  it('GET：拼接 baseURL 与查询参数，默认 JSON 头与凭证策略，不发送请求体', async () => {
    const result = await get<{ code: number }>('/users', {
      page: 1,
      active: true,
      q: 'a b',
    });

    expect(result).toEqual({ code: 0 });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/users?page=1&active=true&q=a+b');
    expect(init.method).toBe('GET');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe(
      'application/json',
    );
    expect(init.credentials).toBe('same-origin');
    expect(init.body).toBeUndefined();
    expect(init.signal).toBeDefined();
  });

  it('POST / PUT / PATCH：序列化请求体；DELETE 不带请求体', async () => {
    await post('/a', { name: 'aura' });
    await put('/b', { id: 1 });
    await patch('/c', { flag: false });
    await del('/d');

    const calls = fetchMock.mock.calls.map(([url, init]) => ({
      url,
      method: init.method,
      body: init.body,
    }));
    expect(calls).toEqual([
      { url: '/a', method: 'POST', body: '{"name":"aura"}' },
      { url: '/b', method: 'PUT', body: '{"id":1}' },
      { url: '/c', method: 'PATCH', body: '{"flag":false}' },
      { url: '/d', method: 'DELETE', body: undefined },
    ]);
  });

  it('setRequestDefaults 合并全局配置，单次请求的显式配置优先', async () => {
    setRequestDefaults({ baseURL: 'https://api.example.com' });
    await get('/ping', undefined, { headers: { 'X-Trace': '1' } });
    await request({ url: '/ping', baseURL: 'https://other.example.com' });

    expect(fetchMock.mock.calls[0][0]).toBe('https://api.example.com/ping');
    expect(fetchMock.mock.calls[0][1].headers).toMatchObject({
      'Content-Type': 'application/json',
      'X-Trace': '1',
    });
    expect(fetchMock.mock.calls[1][0]).toBe('https://other.example.com/ping');
  });

  it('beforeRequest 可改写配置，afterResponse 可变换响应', async () => {
    fetchMock.mockResolvedValueOnce(
      mockResponse({ code: 0, data: { id: 7 }, message: 'ok' }),
    );
    const result = await request<number>({
      url: '/raw',
      beforeRequest: (config) => ({
        ...config,
        url: '/rewritten',
        headers: { Authorization: 'Bearer t' },
      }),
      afterResponse: (res) => (res as { data: { id: number } }).data.id,
    });

    expect(result).toBe(7);
    expect(fetchMock.mock.calls[0][0]).toBe('/rewritten');
    expect(
      (fetchMock.mock.calls[0][1].headers as Record<string, string>)
        .Authorization,
    ).toBe('Bearer t');
  });

  it.each([
    ['text', 'text'],
    ['blob', 'blob'],
    ['arrayBuffer', 'arrayBuffer'],
  ] as const)('responseType=%s 时调用对应解析方法', async (type, method) => {
    const res = mockResponse('payload');
    fetchMock.mockResolvedValueOnce(res);
    await request({ url: '/file', responseType: type });
    expect(res[method]).toHaveBeenCalledTimes(1);
    expect(res.json).not.toHaveBeenCalled();
  });

  it('默认导出与具名导出指向同一个 request 函数', () => {
    expect(request).toBe(namedRequest);
  });

  // ---- 边界 ----
  it('边界：空参数对象不追加问号', async () => {
    await get('/empty', {});
    expect(fetchMock.mock.calls[0][0]).toBe('/empty');
  });

  it('边界：HEAD 请求即使传入 data 也不发送请求体', async () => {
    await request({ url: '/head', method: 'HEAD', data: { ignored: true } });
    expect(fetchMock.mock.calls[0][1].body).toBeUndefined();
  });

  // ---- 异常 ----
  it('异常：非 2xx 响应抛出携带状态码的 RequestError', async () => {
    fetchMock.mockResolvedValueOnce(
      mockResponse(null, { ok: false, status: 404, statusText: 'Not Found' }),
    );
    const error = await get('/missing').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RequestError);
    expect(error).toMatchObject({
      name: 'RequestError',
      code: 404,
      message: '请求失败: 404 Not Found',
    });
  });

  it('异常：中止（AbortError）映射为 408 超时错误', async () => {
    fetchMock.mockRejectedValueOnce(
      new DOMException('The operation was aborted.', 'AbortError'),
    );
    await expect(get('/slow')).rejects.toMatchObject({
      code: 408,
      message: '请求超时',
    });
  });

  it('异常：超过 timeout 时主动中止请求并抛出 408', async () => {
    fetchMock.mockImplementationOnce(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () =>
            reject(new DOMException('aborted', 'AbortError')),
          );
        }),
    );
    await expect(request({ url: '/hang', timeout: 5 })).rejects.toMatchObject({
      code: 408,
    });
  });

  it('异常：网络层其他错误原样抛出', async () => {
    const networkError = new TypeError('Failed to fetch');
    fetchMock.mockRejectedValueOnce(networkError);
    await expect(get('/offline')).rejects.toBe(networkError);
  });
});
