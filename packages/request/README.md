# @aura-react-comp/request

基于原生 `fetch` 的零依赖、工业级轻量 HTTP 请求客户端，提供多实例隔离、异步拦截器链、外部 `AbortSignal` 取消透传、超时区分与指数退避重试能力。

## 特性

- **零第三方运行时依赖**：直接基于标准 Fetch API，支持浏览器与 Node 18+，支持 Tree-shaking（`sideEffects: false`）。
- **多实例隔离**：通过 `createRequest()` 为不同业务域创建独立实例，配置与拦截器互不污染。
- **异步拦截器链**：支持 `interceptors.request` 与 `interceptors.response` 的 `use` / `eject` / `clear`，完整支持 `Promise` 与错误恢复。
- **取消与超时语义分离**：透传外部 `AbortSignal` 并与 `timeout` 合成（不依赖 `AbortSignal.any`，自动清理监听器），精准区分 `isTimeout`（408 / `ERR_TIMEOUT`）与 `isCanceled`（0 / `ERR_CANCELED`）。
- **可选指数退避重试**：默认关闭；开启后默认仅对网络异常、408、429 与 5xx 重试，主动取消绝不重试，等待退避期间亦可被 `signal` 立即中断。
- **智能请求体与参数处理**：自动过滤 `params` 中的 `undefined` / `null`；发送 `FormData`、`Blob`、`URLSearchParams`、`string` 等原生请求体时不强行 `JSON.stringify` 且不覆盖 `Content-Type`。

## 安装

```bash
pnpm add @aura-react-comp/request
```

## 快速开始

### 1. 直接使用默认实例

```ts
import request, {
  get,
  post,
  setRequestDefaults,
  interceptors,
} from '@aura-react-comp/request';

setRequestDefaults({
  baseURL: 'https://api.example.com',
  timeout: 8000,
});

const reqId = interceptors.request.use(async (config) => {
  const token = await Promise.resolve('demo-token');
  return {
    ...config,
    headers: { ...config.headers, Authorization: `Bearer ${token}` },
  };
});

const users = await get('/users', { page: 1, keyword: undefined });
await post('/users', { name: 'Aura' });

// 按需注销拦截器
interceptors.request.eject(reqId);
```

### 2. 创建独立多实例（推荐）

```ts
import { createRequest } from '@aura-react-comp/request';

const authClient = createRequest({
  baseURL: 'https://auth.example.com',
  timeout: 5000,
  headers: { 'X-App': 'aura-console' },
});

const dataClient = createRequest({
  baseURL: 'https://data.example.com',
  retry: { count: 2, delay: 300, backoff: 'exponential' },
});

authClient.interceptors.response.use(
  (res) => res,
  (error) => {
    // 仅处理 authClient 的错误，不影响 dataClient
    throw error;
  },
);

const profile = await authClient.get('/me');
const metrics = await dataClient.get('/metrics', { range: '7d' });
```

### 3. 外部取消（`AbortSignal`）与超时区分

```ts
import { get, RequestError } from '@aura-react-comp/request';

const controller = new AbortController();

try {
  await get('/slow-report', undefined, {
    timeout: 5000,
    signal: controller.signal,
  });
} catch (err) {
  if (err instanceof RequestError) {
    if (err.isCanceled) {
      // 用户主动取消：err.code === 0, err.errorCode === 'ERR_CANCELED'
    } else if (err.isTimeout) {
      // 请求超时：err.code === 408, err.errorCode === 'ERR_TIMEOUT'
    } else {
      // HTTP 非 2xx：err.code === status, err.response 可访问原始响应
    }
  }
}
```

### 4. 自动重试（固定间隔 / 指数退避）

```ts
import { get } from '@aura-react-comp/request';

// 简写：最多重试 2 次，默认 300ms 指数退避（300ms -> 600ms）
await get('/unstable', undefined, { retry: 2 });

// 完整配置
await get('/rate-limited', undefined, {
  retry: {
    count: 3,
    delay: 200,
    backoff: 'fixed',
    retryOn: (error, attempt) => attempt <= 3 && !(error instanceof TypeError),
  },
});
```

### 5. 上传 FormData / 原始字符串

```ts
import { post } from '@aura-react-comp/request';

const form = new FormData();
form.append('file', new Blob(['hello'], { type: 'text/plain' }), 'demo.txt');

// 自动跳过 JSON.stringify，且不硬设 Content-Type，交由浏览器自动生成 boundary
await post('/upload', form);
```

## API 概览

| 导出                                     | 说明                                                                                        |
| ---------------------------------------- | ------------------------------------------------------------------------------------------- |
| `createRequest`                          | 多实例工厂，返回独立的 `{ request, get, post, put, del, patch, setDefaults, interceptors }` |
| `request` / default                      | 全局默认实例的核心请求函数                                                                  |
| `get` / `post` / `put` / `del` / `patch` | 全局默认实例的快捷请求方法                                                                  |
| `setRequestDefaults`                     | 更新全局默认实例的配置                                                                      |
| `interceptors`                           | 全局默认实例的 `{ request, response }` 拦截器管理器                                         |
| `RequestError`                           | 统一错误类，附带 `code`、`errorCode`、`response`、`config`、`isCanceled`、`isTimeout`       |

## 许可证

MIT
