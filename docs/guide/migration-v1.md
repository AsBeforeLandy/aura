---
title: 1.0 升级指南
description: Aura v1.0.0 正式版升级与迁移指南、React 18/19 双版本兼容矩阵与公共 API 稳定性契约
order: 10
toc: content
---

# Aura `v1.0.0` 升级与迁移指南

`v1.0.0` 是 Aura 组件库的首个正式稳定主版本。在发布前，我们对全部 **11 个公开包**完成了源码级稳定性体检、内存与 GPU 资源释放治理、无障碍（a11y）与 SSR 回归、以及 **React 18 & React 19 双版本全包兼容**。

---

## 一、环境与版本要求

| 依赖                  | 最低要求                                           | 推荐版本              |
| :-------------------- | :------------------------------------------------- | :-------------------- |
| **Node.js**           | `^20.19.0 \|\| ^22.13.0 \|\| >=24`                 | Node 24 LTS           |
| **React / React DOM** | `>=18.0.0`（支持 React 18 & React 19）             | React 18.3+ / 19.x    |
| **TypeScript**        | `>=5.0`                                            | TypeScript 5.8+ / 6.0 |
| **浏览器**            | Chrome 84+ / Edge 84+ / Firefox 63+ / Safari 14.1+ | 现代常青浏览器        |

---

## 二、破坏性变更与依赖调整（从 `0.x` 升级）

`v1.0.0` 尽量保持向后平滑，仅有以下 **2 项 peerDependency 显式声明调整**（面向消费方严格包管理器如 pnpm）：

### 1. `@aura-react-comp/charts-3d`：`@react-three/fiber` 调整为 `peerDependencies`

为实现全 11 包 100% 同时支持 React 18 与 React 19，`@react-three/fiber` 不再硬锁在 `dependencies` 中，而是支持 `^8.17.10 || ^9.0.0` 双版本 peer：

- **React 18 项目**：

```bash
pnpm add @aura-react-comp/charts-3d three @react-three/fiber@^8.17.10
```

- **React 19 项目**：

```bash
pnpm add @aura-react-comp/charts-3d three @react-three/fiber@^9.0.0
```

> 3D 组件内部仅使用 `Canvas`、`useFrame`、`useThree` 三个跨版本一致核心原语，业务代码无需改动。

### 2. `@aura-react-comp/business`：显式声明 `@ant-design/icons` 为 `peerDependencies`

`SearchForm` 等业务组件依赖 `@ant-design/icons`（`>=5.0.0`）。此前依赖未在 `package.json` 显式列出，在 pnpm 严格模式下可能出现幽灵依赖问题。升级 1.0 后请确保应用已安装：

```bash
pnpm add @aura-react-comp/business @ant-design/icons
```

---

## 三、行为修正与推荐迁移（非破坏性，向后兼容）

以下改进在 `v1.0.0` 中自动生效或保留旧名兼容：

### 1. `ThemeProvider` / `ConfigProvider` 新增 `defaultMode` 与局部隔离 `scoped`

- 新增 `defaultMode?: ThemeMode`（优先级高于历史 `defaultTheme`），推荐统一使用 `mode` / `defaultMode` / `setMode` / `toggleMode`；
- 新增 `scoped?: boolean`：嵌套的 `ThemeProvider` / `ConfigProvider` 默认自动隔离在 `.aura-theme-scope` 容器上，不再覆盖全局 `document.documentElement`。

### 2. `@aura-react-comp/x`：`Folder` 属性名更正

- `FolderProps.directoryTreeWith` 更正为 **`directoryTreeWidth`**（1.0 保留旧名回退兼容，建议迁移至正确拼写）。

### 3. `@aura-react-comp/editor`：增强类型与回调签名

- `EditorProps.onReady` 参数类型由 `unknown` 收窄为 Tiptap `Editor` 实例类型；
- `EditorProps.editorProps` 正式透传至底层 Tiptap `useEditor`；
- 新增导出 `ResolvedImageFeature` 类型。

### 4. `@aura-react-comp/request`：空响应体与零依赖

- `204` / `205` 或空响应体在 `responseType: 'json'` 下安全返回 `undefined`，不再抛出 `SyntaxError` 或触发误重试；
- 移除冗余的 `@aura-react-comp/shared` 依赖，真正实现零运行时依赖；
- `GET` / `HEAD` 请求不再默认附加 `Content-Type: application/json`，减少不必要的 CORS 预检。

### 5. `@aura-react-comp/shared`：`generateCSSVariables()` 输出对齐

- `spacing` 数值自动附加 `px` 单位（`--aura-spacing-1: 4px`），驼峰键名转为 kebab-case（`--aura-font-size-xs`），与 `@aura-react-comp/design/tokens.css` 完全一致；
- `debounce()` 返回值新增 `.cancel()` 方法；`isEmpty()` 正确支持 `Map`、`Set`、`Date` 与 `RegExp`。

---

## 四、`@deprecated` 废弃项兼容与 2.0 清理预告

为保障 `0.x → 1.0` 平滑升级，以下废弃项在 `v1.0.0` 中继续保留兼容，计划在 **`v2.0.0`** 移除：

| 包名                      | 废弃 API                                    | 1.0 推荐替代                      |
| :------------------------ | :------------------------------------------ | :-------------------------------- |
| `@aura-react-comp/design` | `type Theme`                                | `type ThemeMode`                  |
| `@aura-react-comp/design` | `ThemeProviderProps.theme` / `defaultTheme` | `mode` / `defaultMode`            |
| `@aura-react-comp/design` | `useTheme().{theme, setTheme, toggleTheme}` | `mode` / `setMode` / `toggleMode` |
| `@aura-react-comp/x`      | `UseXChatOptions.initialMessages`           | `defaultMessages`                 |
| `@aura-react-comp/x`      | `FolderProps.directoryTreeWith`             | `directoryTreeWidth`              |

---

## 五、1.0 公共 API 冻结与语义化版本契约

自 `v1.0.0` 起，全部 11 个公开包严格遵循 **SemVer 2.0.0**：

1. **导出稳定**：各包 `package.json#exports` 与 `src/index.ts` 导出的组件、Hook、工具函数与公开 TypeScript 类型均视为稳定公共契约，在 `1.x` 生命周期内不引入破坏性变更；
2. **令牌稳定**：`--aura-*`、`--aura-x-*`、`--aura-motion-*` 设计令牌名在 `1.x` 内保持向后兼容，仅做增量扩展；
3. **内部边界**：包内 `_utils/`、`_internal/` 与未在 `exports` 声明的内部路径不纳入公共契约，请勿深层路径导入。
