export class RequestError extends Error {
  declare code: number;
  declare errorCode?: string;
  declare response?: Response;
  declare config?: RequestConfig;
  declare isCanceled?: boolean;
  declare isTimeout?: boolean;

  constructor(message: string, code: number, options?: RequestErrorOptions) {
    super(message);
    this.name = 'RequestError';
    if (options) {
      const ec = options.code;
      Object.assign(this, options, {
        errorCode: ec,
        isCanceled: options.isCanceled ?? (ec === 'ERR_CANCELED' || undefined),
        isTimeout: options.isTimeout ?? (ec === 'ERR_TIMEOUT' || undefined),
      });
    }
    this.code = code;
  }
}

type Handler<V> = [
  ((value: V) => V | Promise<V>) | undefined,
  ((error: unknown) => unknown) | undefined,
];

const createManager = <V>() => {
  const map = new Map<number, Handler<V>>();
  let seq = 0;
  const api: InterceptorManager<V> = {
    use: (f, r) => (map.set(seq, [f, r]), seq++),
    eject: (id) => {
      map.delete(id);
    },
    clear: () => map.clear(),
  };
  return [map, api] as const;
};

const runChain = async <V>(
  handlers: Map<number, Handler<V>>,
  value: V,
  isErr = false,
  err?: unknown,
): Promise<V> => {
  let cur = value;
  for (const h of handlers.values()) {
    const fn = h[isErr ? 1 : 0];
    if (!fn) continue;
    try {
      cur = (await fn((isErr ? err : cur) as never)) as V;
      isErr = false;
    } catch (e) {
      isErr = true;
      err = e;
    }
  }
  if (isErr) throw err;
  return cur;
};

const appendQuery = (url: string, params?: QueryParams): string => {
  if (!params) return url;
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v != null) sp.append(k, String(v));
  }
  const qs = sp.toString();
  return qs ? `${url}${url.includes('?') ? '&' : '?'}${qs}` : url;
};

const isRawBody = (d: unknown): d is BodyInit =>
  typeof d === 'string' ||
  ArrayBuffer.isView(d) ||
  [
    ArrayBuffer,
    globalThis.FormData,
    globalThis.Blob,
    globalThis.URLSearchParams,
  ].some((C) => C && d instanceof C);

const canceledError = (config?: RequestConfig) =>
  new RequestError('请求已取消', 0, {
    code: 'ERR_CANCELED',
    isCanceled: true,
    config,
  });

const waitRetry = (
  ms: number,
  signal?: AbortSignal,
  config?: RequestConfig,
): Promise<void> => {
  if (signal?.aborted) return Promise.reject(canceledError(config));
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(tid);
      reject(canceledError(config));
    };
    const tid = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
};

const executeOnce = async <T>(config: RequestConfig<T>): Promise<T> => {
  const {
    url,
    method = 'GET',
    headers,
    params,
    data,
    baseURL = '',
    timeout = 10000,
    credentials,
    responseType = 'json',
    signal: ext,
  } = config;
  if (ext?.aborted) throw canceledError(config);

  const ac = new AbortController();
  let reason: number = 0;
  const onAbort = () => {
    reason = 1;
    ac.abort();
  };
  ext?.addEventListener('abort', onAbort, { once: true });
  const tid =
    timeout > 0
      ? setTimeout(() => {
          reason = 2;
          ac.abort();
        }, timeout)
      : undefined;

  const sendBody = method !== 'GET' && method !== 'HEAD' && data !== undefined;
  const raw = sendBody && isRawBody(data);
  const h: Record<string, string> = { ...headers };
  if (
    sendBody &&
    !raw &&
    !Object.keys(h).some((k) => /^content-type$/i.test(k))
  ) {
    h['Content-Type'] = 'application/json';
  }

  try {
    const res = await fetch(appendQuery(`${baseURL}${url}`, params), {
      method,
      headers: h,
      credentials,
      signal: ac.signal,
      ...(sendBody ? { body: raw ? data : JSON.stringify(data) } : {}),
    });
    if (!res.ok) {
      throw new RequestError(
        `请求失败: ${res.status} ${res.statusText}`,
        res.status,
        { code: 'ERR_BAD_RESPONSE', response: res, config },
      );
    }
    if (responseType === 'json') {
      if (res.status === 204 || res.status === 205) {
        return undefined as T;
      }
      const text = await res.text();
      if (!text.trim()) {
        return undefined as T;
      }
      try {
        return JSON.parse(text) as T;
      } catch {
        throw new RequestError('响应 JSON 解析失败', res.status, {
          code: 'ERR_PARSE',
          response: res,
          config,
        });
      }
    }
    return (await res[responseType]()) as T;
  } catch (e) {
    if (reason === 1 || ext?.aborted) throw canceledError(config);
    if (
      reason === 2 ||
      (e as { name?: string } | null)?.name === 'AbortError'
    ) {
      throw new RequestError('请求超时', 408, {
        code: 'ERR_TIMEOUT',
        isTimeout: true,
        config,
      });
    }
    throw e;
  } finally {
    clearTimeout(tid);
    ext?.removeEventListener('abort', onAbort);
  }
};

export const createRequest = (
  defaults: Partial<RequestConfig> = {},
): RequestInstance => {
  const cfg: Partial<RequestConfig> = {
    baseURL: '',
    timeout: 10000,
    credentials: 'same-origin',
    responseType: 'json',
    ...defaults,
    headers: { ...defaults.headers },
  };
  const [reqMap, reqApi] = createManager<RequestConfig>();
  const [resMap, resApi] = createManager<unknown>();

  const request = async <T = unknown>(input: RequestConfig<T>): Promise<T> => {
    const merged: RequestConfig<T> = {
      ...cfg,
      ...input,
      headers: { ...cfg.headers, ...input.headers },
    };

    try {
      let cur = reqMap.size
        ? ((await runChain(reqMap, merged)) as RequestConfig<T>)
        : merged;
      if (cur.beforeRequest) cur = await cur.beforeRequest(cur);

      const {
        count = 0,
        delay = 300,
        maxDelay = 30_000,
        backoff,
        retryOn,
      }: Partial<RetryOptions> = typeof cur.retry === 'number'
        ? { count: cur.retry }
        : (cur.retry ?? {});
      const max = Math.max(0, Math.floor(count));
      const baseDelay = Math.max(0, Number.isFinite(delay) ? delay : 300);
      const capDelay = Math.max(
        0,
        Number.isFinite(maxDelay) ? maxDelay : 30_000,
      );
      let attempt = 0;
      let result: T;

      for (;;) {
        try {
          result = await executeOnce<T>(cur);
          break;
        } catch (e) {
          const canRetry =
            !(
              (e instanceof RequestError &&
                (e.isCanceled || e.errorCode === 'ERR_PARSE')) ||
              cur.signal?.aborted
            ) &&
            attempt < max &&
            (retryOn
              ? retryOn(e, attempt + 1)
              : !(e instanceof RequestError) ||
                e.isTimeout ||
                e.code === 408 ||
                e.code === 429 ||
                e.code >= 500);
          if (!canRetry) throw e;
          attempt += 1;
          const waitMs = Math.min(
            backoff === 'fixed' ? baseDelay : baseDelay * 2 ** (attempt - 1),
            capDelay,
          );
          await waitRetry(waitMs, cur.signal, cur);
        }
      }

      if (cur.afterResponse) result = (await cur.afterResponse(result)) as T;
      return resMap.size ? ((await runChain(resMap, result)) as T) : result;
    } catch (e) {
      if (resMap.size) return (await runChain(resMap, undefined, true, e)) as T;
      throw e;
    }
  };

  const withBody =
    (method: HttpMethod) =>
    <T = unknown>(url: string, data?: unknown, c?: Partial<RequestConfig<T>>) =>
      request<T>({ ...c, url, method, data });

  return {
    request,
    get: (url, params, c) => request({ ...c, url, method: 'GET', params }),
    post: withBody('POST'),
    put: withBody('PUT'),
    del: (url, c) => request({ ...c, url, method: 'DELETE' }),
    patch: withBody('PATCH'),
    setDefaults: (c) => {
      const { headers: nextHeaders, ...rest } = c;
      Object.assign(cfg, rest);
      if ('headers' in c) {
        cfg.headers = nextHeaders ? { ...cfg.headers, ...nextHeaders } : {};
      }
    },
    interceptors: { request: reqApi, response: resApi },
  };
};

export const {
  request,
  get,
  post,
  put,
  del,
  patch,
  setDefaults: setRequestDefaults,
  interceptors,
} = createRequest();

export default request;

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD';
export type QueryParamValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryParamValue>;

export interface RetryOptions {
  /** 最大重试次数（不含首次请求）；默认 0 */
  count: number;
  /** 基础重试延迟（毫秒，非负）；默认 300 */
  delay?: number;
  /** 重试延迟上限（毫秒，非负）；默认 30_000 */
  maxDelay?: number;
  /** 退避策略：固定间隔或指数退避；默认 'exponential' */
  backoff?: 'fixed' | 'exponential';
  /** 自定义重试判定，attempt 从 1 开始（外部主动取消与 JSON 解析失败绝不重试） */
  retryOn?: (error: unknown, attempt: number) => boolean;
}

export interface RequestConfig<T = unknown> {
  /** 请求地址 */
  url: string;
  /** 请求方法 */
  method?: HttpMethod;
  /** 请求头 */
  headers?: Record<string, string>;
  /** 查询参数（自动过滤 undefined / null） */
  params?: QueryParams;
  /** 请求体 */
  data?: unknown;
  /** 基础 URL 前缀 */
  baseURL?: string;
  /** 请求超时时间（毫秒）；传 0 表示不设超时，默认 10000 */
  timeout?: number;
  /** 携带凭证 */
  credentials?: RequestCredentials;
  /** 响应类型 */
  responseType?: 'json' | 'text' | 'blob' | 'arrayBuffer';
  /** 外部取消信号 */
  signal?: AbortSignal;
  /** 失败自动重试次数或详细策略，默认不重试 */
  retry?: number | RetryOptions;
  /** 单次请求前拦截器（向后兼容） */
  beforeRequest?: (
    config: RequestConfig<T>,
  ) => RequestConfig<T> | Promise<RequestConfig<T>>;
  /** 单次响应后拦截器（向后兼容） */
  afterResponse?: (response: unknown) => unknown;
}

export interface ApiResponse<T = unknown> {
  code: number;
  data: T;
  message: string;
}

export interface RequestErrorOptions {
  /** 语义错误码，如 'ERR_TIMEOUT' | 'ERR_CANCELED' | 'ERR_BAD_RESPONSE' | 'ERR_PARSE' */
  code?: string;
  /** 原始 Fetch Response 对象 */
  response?: Response;
  /** 触发错误时的请求配置 */
  config?: RequestConfig;
  /** 是否为外部 AbortSignal 主动取消 */
  isCanceled?: boolean;
  /** 是否为超时中断 */
  isTimeout?: boolean;
}

export interface InterceptorManager<V> {
  /** 注册拦截器（支持同步与异步），返回可用于 eject 的 ID */
  use: (
    onFulfilled?: (value: V) => V | Promise<V>,
    onRejected?: (error: unknown) => unknown,
  ) => number;
  /** 按 ID 注销拦截器 */
  eject: (id: number) => void;
  /** 清空全部拦截器 */
  clear: () => void;
}

export interface RequestInstance {
  request: <T = unknown>(config: RequestConfig<T>) => Promise<T>;
  get: <T = unknown>(
    url: string,
    params?: QueryParams,
    config?: Partial<RequestConfig<T>>,
  ) => Promise<T>;
  post: <T = unknown>(
    url: string,
    data?: unknown,
    config?: Partial<RequestConfig<T>>,
  ) => Promise<T>;
  put: <T = unknown>(
    url: string,
    data?: unknown,
    config?: Partial<RequestConfig<T>>,
  ) => Promise<T>;
  del: <T = unknown>(
    url: string,
    config?: Partial<RequestConfig<T>>,
  ) => Promise<T>;
  patch: <T = unknown>(
    url: string,
    data?: unknown,
    config?: Partial<RequestConfig<T>>,
  ) => Promise<T>;
  setDefaults: (config: Partial<RequestConfig>) => void;
  interceptors: {
    request: InterceptorManager<RequestConfig>;
    response: InterceptorManager<unknown>;
  };
}
