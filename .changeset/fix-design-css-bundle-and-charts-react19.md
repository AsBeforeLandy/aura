---
'@aura-react-comp/design': patch
'@aura-react-comp/charts': patch
---

修复消费侧无 Less 环境构建与 React 19 类型兼容性：

- **`@aura-react-comp/design`**：新增 `scripts/build-styles.mjs`，构建期自动将 `tokens.css` 与全部 45 个组件 `.less` 预编译合并为 `esm/style.css` 并剥离 ESM 产物中的 `.less` 副作用导入，让未安装 `less` 的 Vite / Next.js 消费项目开箱零报错构建（同时新增 `./tokens.css` 子路径兼容）；
- **`@aura-react-comp/charts`**：将 `useChartExport` 返回的 `containerRef` 修正为 `React.RefObject<T | null>`，完整兼容 React 18 与 React 19 类型定义。
