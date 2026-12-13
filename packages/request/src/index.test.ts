import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request, {
  RequestError,
  createRequest,
  del,
  get,
  interceptors,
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
    text: vi.fn(async () =>
      typeof body === 'string'
        ? body
        : body == null
          ? ''
          : JSON.stringify(body),
    ),
    blob: vi.fn(async () => ({ kind: 'blob', body })),
    arrayBuffer: vi.fn(async () => ({ kind: 'arrayBuffer', body })),
  };
}

/** 构造一个挂起直到 signal 中止的 fetch 实现 */
function createPendingFetch() {
  return (_url: string, init: RequestInit) =>
    new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () =>
        reject(new DOMException('aborted', 'AbortError')),
      );
    });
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
    vi.useRealTimers();
    vi.unstubAllGlobals();
    // 全局默认配置与拦截器是模块级可变状态，逐条用例复位避免相互污染
    setRequestDefaults({
      ...DEFAULTS,
      headers: undefined,
      retry: undefined,
      beforeRequest: undefined,
      afterResponse: undefined,
    });
    interceptors.request.clear();
    interceptors.response.clear();
  });

  // ---- 基础请求与向后兼容 ----
  it('GET：拼接 baseURL 与查询参数，默认不设 Content-Type，不发送请求体', async () => {
    const result = await get<{ code: number }>('/users', {
      page: 1,
      active: true,
      q: 'a b',
    });

    expect(result).toEqual({ code: 0 });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/users?page=1&active=true&q=a+b');
    expect(init.method).toBe('GET');
    expect(
      (init.headers as Record<string, string>)['Content-Type'],
    ).toBeUndefined();
    expect(init.credentials).toBe('same-origin');
    expect(init.body).toBeUndefined();
    expect(init.signal).toBeDefined();
  });

  it('POST / PUT / PATCH：序列化对象请求体并自动设 JSON Content-Type；DELETE 不带请求体与默认 Content-Type', async () => {
    await post('/a', { name: 'aura' });
    await put('/b', { id: 1 });
    await patch('/c', { flag: false });
    await del('/d');

    const calls = fetchMock.mock.calls.map(([url, init]) => ({
      url,
      method: init.method,
      body: init.body,
      contentType: (init.headers as Record<string, string>)['Content-Type'],
    }));
    expect(calls).toEqual([
      {
        url: '/a',
        method: 'POST',
        body: '{"name":"aura"}',
        contentType: 'application/json',
      },
      {
        url: '/b',
        method: 'PUT',
        body: '{"id":1}',
        contentType: 'application/json',
      },
      {
        url: '/c',
        method: 'PATCH',
        body: '{"flag":false}',
        contentType: 'application/json',
      },
      {
        url: '/d',
        method: 'DELETE',
        body: undefined,
        contentType: undefined,
      },
    ]);
  });

  it('setRequestDefaults 浅合并默认头且不共享外部引用，单次显式配置优先', async () => {
    const sharedHeaders: Record<string, string> = {
      'X-App': 'aura',
      'X-Trace': '0',
    };
    setRequestDefaults({
      baseURL: 'https://api.example.com',
      headers: sharedHeaders,
    });
    // 外部修改原对象不应污染默认配置
    sharedHeaders['X-App'] = 'mutated';
    // 二次 setDefaults 应浅合并 headers 而非覆盖丢弃旧头
    setRequestDefaults({ headers: { 'X-Env': 'prod' } });

    await get('/ping', undefined, { headers: { 'X-Trace': '1' } });
    await request({ url: '/ping', baseURL: 'https://other.example.com' });

    expect(fetchMock.mock.calls[0][0]).toBe('https://api.example.com/ping');
    expect(fetchMock.mock.calls[0][1].headers).toEqual({
      'X-App': 'aura',
      'X-Env': 'prod',
      'X-Trace': '1',
    });
    expect(fetchMock.mock.calls[1][0]).toBe('https://other.example.com/ping');
  });

  it('beforeRequest 与 afterResponse 支持同步和异步改写', async () => {
    fetchMock.mockResolvedValueOnce(
      mockResponse({ code: 0, data: { id: 7 }, message: 'ok' }),
    );
    const result = await request<number>({
      url: '/raw',
      beforeRequest: async (config) => ({
        ...config,
        url: '/rewritten',
        headers: { ...config.headers, Authorization: 'Bearer t' },
      }),
      afterResponse: async (res) => (res as { data: { id: number } }).data.id,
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

  it('RequestError 支持 2 参数与 3 参数构造并自动派生超时/取消标识', () => {
    const basic = new RequestError('boom', 500);
    expect(basic).toMatchObject({
      name: 'RequestError',
      message: 'boom',
      code: 500,
    });
    expect(basic.isCanceled).toBeUndefined();
    expect(basic.isTimeout).toBeUndefined();

    const timeoutErr = new RequestError('请求超时', 408, {
      code: 'ERR_TIMEOUT',
    });
    expect(timeoutErr).toMatchObject({
      code: 408,
      errorCode: 'ERR_TIMEOUT',
      isTimeout: true,
    });

    const cancelErr = new RequestError('请求已取消', 0, {
      code: 'ERR_CANCELED',
    });
    expect(cancelErr).toMatchObject({
      code: 0,
      errorCode: 'ERR_CANCELED',
      isCanceled: true,
    });
  });

  // ---- 多实例工厂 createRequest ----
  it('createRequest：多实例配置与拦截器完全隔离，不污染全局实例', async () => {
    const clientA = createRequest({
      baseURL: 'https://a.example.com',
      headers: { 'X-Client': 'A' },
    });
    const clientB = createRequest({
      baseURL: 'https://b.example.com',
    });
    clientB.setDefaults({ headers: { 'X-Client': 'B' } });

    clientA.interceptors.request.use((cfg) => ({
      ...cfg,
      headers: { ...cfg.headers, 'X-Tag': 'from-A' },
    }));
    clientA.interceptors.response.use((res) => ({
      ...(res as Record<string, unknown>),
      source: 'A',
    }));

    const resA = await clientA.get('/items');
    const resB = await clientB.post('/items', { n: 1 });
    await clientB.put('/items/1', { n: 2 });
    await clientB.patch('/items/1', { n: 3 });
    await clientB.del('/items/1');
    const resGlobal = await get('/items');

    expect(resA).toEqual({ code: 0, source: 'A' });
    expect(resB).toEqual({ code: 0 });
    expect(resGlobal).toEqual({ code: 0 });

    expect(fetchMock.mock.calls[0][0]).toBe('https://a.example.com/items');
    expect(fetchMock.mock.calls[0][1].headers).toMatchObject({
      'X-Client': 'A',
      'X-Tag': 'from-A',
    });
    expect(fetchMock.mock.calls[1][0]).toBe('https://b.example.com/items');
    expect(fetchMock.mock.calls[1][1].headers).toMatchObject({
      'X-Client': 'B',
    });
    expect(
      (fetchMock.mock.calls[1][1].headers as Record<string, string>)['X-Tag'],
    ).toBeUndefined();
    expect(fetchMock.mock.calls[5][0]).toBe('/items');
  });

  // ---- 拦截器链（同步 / 异步 / eject / clear / 错误恢复） ----
  it('异步拦截器链按注册顺序执行，且 eject / clear 生效', async () => {
    const order: string[] = [];

    const id1 = interceptors.request.use(async (cfg) => {
      await Promise.resolve();
      order.push('req-1');
      return { ...cfg, headers: { ...cfg.headers, 'X-Step-1': 'ok' } };
    });
    const id2 = interceptors.request.use((cfg) => {
      order.push('req-2');
      return { ...cfg, headers: { ...cfg.headers, 'X-Step-2': 'ok' } };
    });

    const resId1 = interceptors.response.use(async (data) => {
      await Promise.resolve();
      order.push('res-1');
      return { ...(data as Record<string, unknown>), step1: true };
    });
    interceptors.response.use((data) => {
      order.push('res-2');
      return { ...(data as Record<string, unknown>), step2: true };
    });

    const first = await get('/chain');
    expect(first).toEqual({ code: 0, step1: true, step2: true });
    expect(order).toEqual(['req-1', 'req-2', 'res-1', 'res-2']);

    // 注销 req-1 与 res-1 后再次请求
    order.length = 0;
    interceptors.request.eject(id1);
    interceptors.response.eject(resId1);

    const second = await get('/chain');
    expect(second).toEqual({ code: 0, step2: true });
    expect(order).toEqual(['req-2', 'res-2']);
    expect(
      (fetchMock.mock.calls[1][1].headers as Record<string, string>)[
        'X-Step-1'
      ],
    ).toBeUndefined();
    expect(
      (fetchMock.mock.calls[1][1].headers as Record<string, string>)[
        'X-Step-2'
      ],
    ).toBe('ok');

    // eject id2 与 clear 后清空
    interceptors.request.eject(id2);
    interceptors.response.clear();
    order.length = 0;
    const third = await get('/chain');
    expect(third).toEqual({ code: 0 });
    expect(order).toEqual([]);
  });

  it('拦截器 onRejected 支持错误捕获恢复与二次抛出', async () => {
    const client = createRequest();

    // 场景 1：request 拦截器抛错并被后续 request onRejected 恢复
    client.interceptors.request.use(() => {
      throw new Error('req failed');
    });
    client.interceptors.request.use(undefined, () => ({
      url: '/recovered',
      method: 'GET',
    }));
    await client.get('/origin');
    expect(fetchMock.mock.calls[0][0]).toBe('/recovered');

    // 场景 2：response onRejected 恢复 HTTP 404 为兜底值，后续 onFulfilled 接力
    client.interceptors.request.clear();
    client.interceptors.response.use(
      (v) => v,
      (err) => {
        if (err instanceof RequestError && err.code === 404) {
          return { fallback: true };
        }
        throw err;
      },
    );
    client.interceptors.response.use((v) => ({
      ...(v as Record<string, unknown>),
      enhanced: true,
    }));

    fetchMock.mockResolvedValueOnce(
      mockResponse(null, { ok: false, status: 404, statusText: 'Not Found' }),
    );
    const fallbackRes = await client.get('/missing');
    expect(fallbackRes).toEqual({ fallback: true, enhanced: true });

    // 场景 3：response onRejected 再次抛出包装错误
    fetchMock.mockResolvedValueOnce(
      mockResponse(null, {
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      }),
    );
    await expect(client.get('/server-err')).rejects.toMatchObject({
      code: 500,
    });
  });

  // ---- 参数过滤与原始请求体 ----
  it('边界：params 自动过滤 undefined / null，保留 0 / false，且兼容已有查询串', async () => {
    await get('/empty', {});
    await get('/only-nullish', { a: undefined, b: null });
    await get('/items?tab=all', {
      page: 0,
      draft: false,
      omit: undefined,
      nil: null,
    });

    expect(fetchMock.mock.calls[0][0]).toBe('/empty');
    expect(fetchMock.mock.calls[1][0]).toBe('/only-nullish');
    expect(fetchMock.mock.calls[2][0]).toBe(
      '/items?tab=all&page=0&draft=false',
    );
  });

  it('边界：FormData / Blob / URLSearchParams / string 不强行 JSON.stringify 且不硬设 JSON Content-Type', async () => {
    const formData = new FormData();
    formData.append('name', 'aura');
    const blob = new Blob(['hello'], { type: 'text/plain' });
    const urlParams = new URLSearchParams({ k: 'v' });
    const bytes = new Uint8Array([1, 2, 3]);

    await post('/upload', formData);
    await post('/blob', blob);
    await post('/form', urlParams);
    await post('/text', 'raw-string');
    await post('/bin', bytes);
    await post(
      '/custom-ct',
      { a: 1 },
      { headers: { 'content-type': 'application/vnd.api+json' } },
    );

    const [
      [, fdInit],
      [, blobInit],
      [, urlInit],
      [, strInit],
      [, binInit],
      [, customInit],
    ] = fetchMock.mock.calls;

    expect(fdInit.body).toBe(formData);
    expect(
      (fdInit.headers as Record<string, string>)['Content-Type'],
    ).toBeUndefined();

    expect(blobInit.body).toBe(blob);
    expect(
      (blobInit.headers as Record<string, string>)['Content-Type'],
    ).toBeUndefined();

    expect(urlInit.body).toBe(urlParams);
    expect(
      (urlInit.headers as Record<string, string>)['Content-Type'],
    ).toBeUndefined();

    expect(strInit.body).toBe('raw-string');
    expect(
      (strInit.headers as Record<string, string>)['Content-Type'],
    ).toBeUndefined();

    expect(binInit.body).toBe(bytes);
    expect(
      (binInit.headers as Record<string, string>)['Content-Type'],
    ).toBeUndefined();

    expect(customInit.headers).toEqual({
      'content-type': 'application/vnd.api+json',
    });
  });

  it('边界：HEAD 请求即使传入 data 也不发送请求体且不自动设 Content-Type', async () => {
    await request({ url: '/head', method: 'HEAD', data: { ignored: true } });
    expect(fetchMock.mock.calls[0][1].body).toBeUndefined();
    expect(
      (fetchMock.mock.calls[0][1].headers as Record<string, string>)[
        'Content-Type'
      ],
    ).toBeUndefined();
  });

  it('边界：responseType=json 时 204 / 205 与空文本响应返回 undefined 而不抛 SyntaxError', async () => {
    const res204 = mockResponse(null, {
      status: 204,
      statusText: 'No Content',
    });
    const res205 = mockResponse(null, {
      status: 205,
      statusText: 'Reset Content',
    });
    const resEmpty = mockResponse('   ', { status: 200, statusText: 'OK' });

    fetchMock
      .mockResolvedValueOnce(res204)
      .mockResolvedValueOnce(res205)
      .mockResolvedValueOnce(resEmpty);

    await expect(del('/items/1')).resolves.toBeUndefined();
    await expect(post('/reset', { a: 1 })).resolves.toBeUndefined();
    await expect(get('/empty-body')).resolves.toBeUndefined();

    expect(res204.json).not.toHaveBeenCalled();
    expect(res204.text).not.toHaveBeenCalled();
    expect(res205.json).not.toHaveBeenCalled();
    expect(res205.text).not.toHaveBeenCalled();
    expect(resEmpty.json).not.toHaveBeenCalled();
  });

  it('异常：responseType=json 解析失败封装为 ERR_PARSE RequestError 且绝不重试', async () => {
    const invalidRes = mockResponse('<html>bad gateway</html>', {
      status: 200,
      statusText: 'OK',
    });
    fetchMock.mockResolvedValueOnce(invalidRes);

    const retryOn = vi.fn(() => true);
    const error = await post(
      '/orders',
      { amount: 100 },
      { retry: { count: 3, delay: 0, retryOn } },
    ).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(RequestError);
    expect(error).toMatchObject({
      name: 'RequestError',
      code: 200,
      errorCode: 'ERR_PARSE',
      message: '响应 JSON 解析失败',
      response: invalidRes,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(retryOn).not.toHaveBeenCalled();
  });

  // ---- 外部取消 vs 超时与信号清理 ----
  it('异常：非 2xx 响应抛出携带状态码、response 与 config 的 RequestError', async () => {
    const rawRes = mockResponse(null, {
      ok: false,
      status: 404,
      statusText: 'Not Found',
    });
    fetchMock.mockResolvedValueOnce(rawRes);

    const error = await get('/missing').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RequestError);
    expect(error).toMatchObject({
      name: 'RequestError',
      code: 404,
      errorCode: 'ERR_BAD_RESPONSE',
      message: '请求失败: 404 Not Found',
      response: rawRes,
    });
    expect((error as RequestError).config?.url).toBe('/missing');
  });

  it('异常：外部 AbortSignal 预取消时直接抛 ERR_CANCELED 且不发起 fetch', async () => {
    const ac = new AbortController();
    ac.abort();

    const error = await get('/never', undefined, { signal: ac.signal }).catch(
      (e: unknown) => e,
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(error).toBeInstanceOf(RequestError);
    expect(error).toMatchObject({
      code: 0,
      errorCode: 'ERR_CANCELED',
      message: '请求已取消',
      isCanceled: true,
    });
    expect((error as RequestError).isTimeout).toBeUndefined();
  });

  it('异常：同时配置 timeout 与外部 signal 时，外部主动取消抛 ERR_CANCELED 并清理监听器', async () => {
    fetchMock.mockImplementationOnce(createPendingFetch());
    const ac = new AbortController();
    const removeSpy = vi.spyOn(ac.signal, 'removeEventListener');

    const promise = request({
      url: '/cancel-me',
      timeout: 5000,
      signal: ac.signal,
    });
    ac.abort();

    const error = await promise.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RequestError);
    expect(error).toMatchObject({
      code: 0,
      errorCode: 'ERR_CANCELED',
      message: '请求已取消',
      isCanceled: true,
    });
    expect((error as RequestError).isTimeout).toBeUndefined();
    expect(removeSpy).toHaveBeenCalledWith('abort', expect.any(Function));
  });

  it('异常：同时配置 timeout 与外部 signal 时，超时先触发抛 ERR_TIMEOUT 并清理外部监听器', async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementationOnce(createPendingFetch());
    const ac = new AbortController();
    const removeSpy = vi.spyOn(ac.signal, 'removeEventListener');

    const promise = request({
      url: '/slow-both',
      timeout: 50,
      signal: ac.signal,
    });
    const caught = promise.catch((e: unknown) => e);

    await vi.advanceTimersByTimeAsync(60);
    const error = await caught;

    expect(error).toBeInstanceOf(RequestError);
    expect(error).toMatchObject({
      code: 408,
      errorCode: 'ERR_TIMEOUT',
      message: '请求超时',
      isTimeout: true,
    });
    expect((error as RequestError).isCanceled).toBeUndefined();
    expect(removeSpy).toHaveBeenCalledWith('abort', expect.any(Function));
  });

  it('异常：无外部 signal 时底层 AbortError 映射为 408 超时；timeout=0 不启用定时器', async () => {
    fetchMock.mockRejectedValueOnce(
      new DOMException('The operation was aborted.', 'AbortError'),
    );
    await expect(get('/slow')).rejects.toMatchObject({
      code: 408,
      errorCode: 'ERR_TIMEOUT',
      message: '请求超时',
      isTimeout: true,
    });

    const plainAbort = new Error('aborted');
    plainAbort.name = 'AbortError';
    fetchMock.mockRejectedValueOnce(plainAbort);
    await expect(get('/slow-2')).rejects.toMatchObject({
      code: 408,
      isTimeout: true,
    });

    // timeout=0 禁用超时正常完成
    const res = await request({ url: '/no-timeout', timeout: 0 });
    expect(res).toEqual({ code: 0 });
  });

  it('异常：网络层其他错误原样抛出', async () => {
    const networkError = new TypeError('Failed to fetch');
    fetchMock.mockRejectedValueOnce(networkError);
    await expect(get('/offline')).rejects.toBe(networkError);
  });

  // ---- 自动重试与指数退避 ----
  it('重试：支持指数退避与固定延迟，5xx / 429 / 网络错误重试并最终成功', async () => {
    vi.useFakeTimers();

    // 指数退避：delay=100 -> 100ms 后第 1 次重试，200ms 后第 2 次重试
    fetchMock
      .mockRejectedValueOnce(new TypeError('network down'))
      .mockResolvedValueOnce(
        mockResponse(null, {
          ok: false,
          status: 503,
          statusText: 'Service Unavailable',
        }),
      )
      .mockResolvedValueOnce(mockResponse({ ok: 'recovered' }));

    const expPromise = get('/flaky', undefined, {
      retry: { count: 2, delay: 100, backoff: 'exponential' },
    });

    await vi.advanceTimersByTimeAsync(99);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(199);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    await expect(expPromise).resolves.toEqual({ ok: 'recovered' });

    // 固定延迟 + 数字简写 + 429 重试
    fetchMock.mockClear();
    fetchMock
      .mockResolvedValueOnce(
        mockResponse(null, {
          ok: false,
          status: 429,
          statusText: 'Too Many Requests',
        }),
      )
      .mockResolvedValueOnce(mockResponse({ ok: 'fixed' }));

    const fixedPromise = get('/rate-limit', undefined, {
      retry: { count: 1, delay: 50, backoff: 'fixed' },
    });
    await vi.advanceTimersByTimeAsync(50);
    await expect(fixedPromise).resolves.toEqual({ ok: 'fixed' });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // 数字简写 retry: 1 且 delay=0 分支
    fetchMock.mockClear();
    fetchMock
      .mockResolvedValueOnce(
        mockResponse(null, {
          ok: false,
          status: 408,
          statusText: 'Request Timeout',
        }),
      )
      .mockResolvedValueOnce(mockResponse({ ok: 'num' }));
    const numPromise = get('/short', undefined, { retry: 1 });
    await vi.advanceTimersByTimeAsync(300);
    await expect(numPromise).resolves.toEqual({ ok: 'num' });

    fetchMock.mockClear();
    fetchMock
      .mockRejectedValueOnce(new TypeError('blip'))
      .mockResolvedValueOnce(mockResponse({ ok: 'zero-delay' }));
    await expect(
      get('/zero', undefined, { retry: { count: 1, delay: 0 } }),
    ).resolves.toEqual({ ok: 'zero-delay' });
  });

  it('重试：普通 4xx 不重试；自定义 retryOn 可控制重试策略', async () => {
    fetchMock.mockResolvedValueOnce(
      mockResponse(null, {
        ok: false,
        status: 400,
        statusText: 'Bad Request',
      }),
    );
    await expect(get('/bad', undefined, { retry: 2 })).rejects.toMatchObject({
      code: 400,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // 自定义 retryOn
    fetchMock.mockClear();
    const attempts: number[] = [];
    fetchMock
      .mockResolvedValueOnce(
        mockResponse(null, {
          ok: false,
          status: 404,
          statusText: 'Not Found',
        }),
      )
      .mockResolvedValueOnce(mockResponse({ found: true }));

    const res = await get('/custom-retry', undefined, {
      retry: {
        count: 2,
        delay: 0,
        retryOn: (err, attempt) => {
          attempts.push(attempt);
          return err instanceof RequestError && err.code === 404;
        },
      },
    });
    expect(res).toEqual({ found: true });
    expect(attempts).toEqual([1]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('重试：主动取消绝不重试，且在等待退避期间取消会立即中止重试', async () => {
    vi.useFakeTimers();

    // 1. 请求中被外部取消，即便配置 retryOn: () => true 也绝不重试
    fetchMock.mockImplementationOnce(createPendingFetch());
    const ac1 = new AbortController();
    const p1 = get('/abort-no-retry', undefined, {
      signal: ac1.signal,
      retry: { count: 3, delay: 10, retryOn: () => true },
    });
    ac1.abort();
    await expect(p1).rejects.toMatchObject({
      code: 0,
      errorCode: 'ERR_CANCELED',
      isCanceled: true,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // 2. 首次 500 失败进入退避等待，等待中途外部 abort 立即中止且不发起第二次 fetch
    fetchMock.mockClear();
    fetchMock.mockResolvedValue(
      mockResponse(null, {
        ok: false,
        status: 502,
        statusText: 'Bad Gateway',
      }),
    );
    const ac2 = new AbortController();
    const p2 = get('/cancel-during-backoff', undefined, {
      signal: ac2.signal,
      retry: { count: 3, delay: 1000, backoff: 'exponential' },
    });
    const caught2 = p2.catch((e: unknown) => e);

    // 推进到刚进入 1000ms 退避等待
    await vi.advanceTimersByTimeAsync(100);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    ac2.abort();
    const err2 = await caught2;
    expect(err2).toBeInstanceOf(RequestError);
    expect(err2).toMatchObject({
      code: 0,
      errorCode: 'ERR_CANCELED',
      isCanceled: true,
    });

    // 再推进远超退避时间，确认不会发起后续请求
    await vi.advanceTimersByTimeAsync(5000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('重试：指数退避按 maxDelay 封顶（默认 30_000ms），负数 delay / maxDelay 钳制为 0', async () => {
    vi.useFakeTimers();

    // 1. 自定义 maxDelay=250，delay=100 -> 第 1 次 100ms，第 2 次 200ms，第 3 次被封顶为 250ms（而非 400ms）
    fetchMock
      .mockRejectedValueOnce(new TypeError('e1'))
      .mockRejectedValueOnce(new TypeError('e2'))
      .mockRejectedValueOnce(new TypeError('e3'))
      .mockResolvedValueOnce(mockResponse({ ok: 'capped' }));

    const p1 = get('/capped', undefined, {
      retry: { count: 3, delay: 100, maxDelay: 250, backoff: 'exponential' },
    });

    await vi.advanceTimersByTimeAsync(100);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(200);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(249);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    await expect(p1).resolves.toEqual({ ok: 'capped' });

    // 2. 默认 maxDelay=30_000ms 封顶
    fetchMock.mockClear();
    fetchMock
      .mockRejectedValueOnce(new TypeError('e1'))
      .mockRejectedValueOnce(new TypeError('e2'))
      .mockResolvedValueOnce(mockResponse({ ok: 'default-cap' }));

    const p2 = get('/default-cap', undefined, {
      retry: { count: 2, delay: 20_000, backoff: 'exponential' },
    });
    await vi.advanceTimersByTimeAsync(20_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    // 第 2 次退避为 min(40_000, 30_000) = 30_000ms
    await vi.advanceTimersByTimeAsync(29_999);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    await expect(p2).resolves.toEqual({ ok: 'default-cap' });

    // 3. 负数 delay 与 maxDelay 钳制为 0 立即重试
    fetchMock.mockClear();
    fetchMock
      .mockRejectedValueOnce(new TypeError('neg'))
      .mockResolvedValueOnce(mockResponse({ ok: 'non-negative' }));

    await expect(
      get('/neg-delay', undefined, {
        retry: { count: 1, delay: -100, maxDelay: -50 },
      }),
    ).resolves.toEqual({ ok: 'non-negative' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('重试：retryOn 触发期间外部 signal 已被取消时，waitRetry 入口立即拒绝 ERR_CANCELED', async () => {
    const ac = new AbortController();
    fetchMock.mockRejectedValueOnce(new TypeError('net err'));

    const promise = get('/abort-in-retry-on', undefined, {
      signal: ac.signal,
      retry: {
        count: 2,
        delay: 0,
        retryOn: () => {
          // 模拟在进入 waitRetry 前一刻信号变为已中止
          ac.abort();
          return true;
        },
      },
    });

    await expect(promise).rejects.toMatchObject({
      code: 0,
      errorCode: 'ERR_CANCELED',
      isCanceled: true,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
