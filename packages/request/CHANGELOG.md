# @aura-react-comp/request

## 0.2.0

### Minor Changes

- e17c37a: 完成 P3 四线演进（x 解耦 antd、charts 生产级交互、design 国际化闭环与高频组件、request 工业化升级）：

  - **`@aura-react-comp/x`**：彻底移除 `antd` 运行时与 `peerDependencies` 强依赖，成为全 React 生态独立可用的 Agentic UI 套件；`Folder` 切换为自研无障碍右键菜单浮层；`XProvider` 转为纯 Aura 令牌 + 轻量 `XLocale` / `useXContext()` 驱动，`buildXThemeConfig()` 返回纯数据 `{ dark, compact, algorithmNames, token }` 供宿主按需桥接。
  - **`@aura-react-comp/charts`**：新增 SVG/Canvas 双内核高清导出（`exportChartSvg` / `exportChartDataUrl` / `downloadChart` / `useChartExport`）、跨图表联动（`ChartSyncProvider` / `useChartSync` / `syncGroup`）、交互式图例筛选（`legend.selectable`）与移动端触摸 Tooltip；构建转译切换为 `esbuild` 进一步压降体积。
  - **`@aura-react-comp/design`**：将全量带文案存量组件（`Pagination`、`Empty`、`Popconfirm`、`Upload`、`Select`、`Form`、`Result`、`Input`、`Spin`、`Tag`、`Alert`、`Button`、`Textarea`、`Radio` 等）统一接入 `LocaleProvider`（`zhCN` / `enUS`）；新增统一 `ConfigProvider` / `useConfig`、分段控制器 `Segmented` 与数字输入框 `InputNumber`。
  - **`@aura-react-comp/request`**：新增 `createRequest()` 多实例工厂、异步请求/响应多拦截器链、外部 `AbortSignal` 透传与取消/超时语义区分、可选固定/指数退避自动重试（`retry`）、过滤空查询参数及 `FormData`/`Blob` 原生请求体透传。
  - **`@aura-react-comp/cli`**：同步最新 146 条全包组件元数据索引、Skill 指南与 `llms.txt` 离线资产。

## 0.1.1

### Patch Changes

- f820ac7: fix: 声明文件相对引用补全扩展名，修复 moduleResolution node16/nodenext（含 TS 6 默认配置）下导出解析失败的问题——此前 skipLibCheck: true 时导出静默降级为 any，skipLibCheck: false 时报 TS2834/TS2835。
- Updated dependencies [f820ac7]
  - @aura-react-comp/shared@0.1.1
