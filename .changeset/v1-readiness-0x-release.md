---
'@aura-react-comp/charts-3d': minor
'@aura-react-comp/business': minor
'@aura-react-comp/x': minor
'@aura-react-comp/editor': minor
'@aura-react-comp/icons': minor
'@aura-react-comp/charts': patch
'@aura-react-comp/motion': patch
'@aura-react-comp/request': patch
'@aura-react-comp/shared': patch
'@aura-react-comp/design': patch
'@aura-react-comp/cli': patch
---

v1.0.0 准入前全仓 11 包深度排雷、元数据标准化与 React 18/19 双版本贯通（0.x 预发验证）：

- **全 11 包 React 18 & 19 双版本兼容**：`@aura-react-comp/charts-3d` 补齐 `"type": "module"` 与中文 README，将 `@react-three/fiber` 调整为 `peerDependencies: "^8.17.10 || ^9.0.0"` 并开放 `react/react-dom: ">=18.0.0"`；
- **全包元数据标准化**：全部 11 公开包统一补齐 `"type": "module"`、`"author"`、`"engines"`；`@aura-react-comp/business` 显式声明 `@ant-design/icons` peer 依赖；`@aura-react-comp/icons` 修正 `sideEffects` 防样式误裁剪；`@aura-react-comp/request` 移除冗余依赖兑现零依赖；
- **31 项 P0 阻断与 40+ 项 P1 问题清零**：涵盖 `x`（流竞态/StrictMode/多工具审批死锁/`Sources` XSS/`XProvider` SSR/`Folder` `directoryTreeWidth` 与键盘导航）、`editor`（`editorProps` 透传/`onReady` 类型/上传守卫/Popover 防裁剪/暗色与国际化）、`charts` & `charts-3d`（`ParticleField` 显存与越界/`Bar3D` >300 柱/`Voxel3D` 更新与空数据/热力图渐变/堆叠面积下沿/隐藏画布膨胀/Infinity 防护）、`business` & `motion`（`PdfViewer` 异步竞态与显存/`CascaderPanel` 受控与右滚/`YearCalendar` 时区/`SearchForm` 折叠保值/`Reveal` 视口触发/`Timeline` 受控与清理/双轴暗色与 10 组件 `useReducedMotion`）、`request`（204/205 空响应与 `ERR_PARSE` 禁重试）、`shared`（`generateCSSVariables` 对齐与 `debounce.cancel()`）、`icons`（全量 74 图标 `forwardRef` 与无障碍）、`design`（`ThemeProvider`/`ConfigProvider` `defaultMode`）与 `cli`（提示词刷新、JSONC/TOML 解析加固与 `doctor` 退出码）。
