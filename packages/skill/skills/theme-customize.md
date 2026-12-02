---
name: aura-theme-customize
description: Use when customizing Aura theme tokens, switching dual-axis light/dark × palette themes, bridging Business/X providers, or configuring i18n LocaleProvider
---

# Aura 主题与国际化自定义指南

## 双轴 Design Token 体系

Aura 的主题由**双轴**组合决定：

- **明暗轴（`data-mode`）**：`light` | `dark`（同时保留 `[data-theme="dark"]` 历史选择器兼容，等价于 `dark × violet`）
- **色板轴（`data-palette`）**：`violet`（紫罗兰，默认）| `ocean`（海蓝）| `sunset`（日落橙）

所有组件样式均通过 CSS Variables 引用，严禁硬编码颜色值。

## 覆盖方式

### 全局覆盖

```css
:root {
  --aura-primary-700: #6d28d9; /* 700 槽为主视觉锚 */
  --aura-radius-md: 12px;
  --aura-mask-bg: rgba(15, 23, 42, 0.5);
}
```

### 局部容器覆盖

```css
.custom-panel {
  --aura-primary-700: #2563eb;
  --aura-x-accent: #2563eb;
}
```

## Token 分类总览（可通过 `aura_token` / `aura token` 实时检索）

| 作用域   | 分类        | 前缀 / 示例                                                                                                    |
| -------- | ----------- | -------------------------------------------------------------------------------------------------------------- |
| `design` | 主色        | `--aura-primary-{50-950}`（`--aura-primary-700` 主锚）                                                         |
| `design` | 灰阶        | `--aura-gray-{50-950}`                                                                                         |
| `design` | 语义色      | `--aura-{success/warning/error/info}` 及 `-light`                                                              |
| `design` | 背景与遮罩  | `--aura-bg{-secondary/-tertiary}`、`--aura-mask-bg`                                                            |
| `design` | 文字与选区  | `--aura-text{-secondary/-tertiary/-inverse}`、`--aura-selection-bg`                                            |
| `design` | 边框        | `--aura-border{-hover}`                                                                                        |
| `design` | 间距 / 圆角 | `--aura-spacing-{1-12}`、`--aura-radius-{sm/md/lg/xl/full}`                                                    |
| `design` | 阴影 / 字号 | `--aura-shadow-{sm/md/lg/glow}`、`--aura-font-size-{xs-3xl}`                                                   |
| `design` | 过渡时长    | `--aura-duration-{fast/normal/slow}`、`--aura-easing`                                                          |
| `x`      | AI 组件令牌 | `--aura-x-{stage-bg/bubble-ai-bg/bubble-user-bg/code-bg/accent/glow/glass-blur}`                               |
| `motion` | 动效令牌    | `--aura-motion-duration-{instant/fast/normal/slow/deliberate}`、`--aura-motion-ease-*`、`--aura-motion-accent` |

## 运行时双轴切换（`ThemeProvider` / `useTheme`）

```tsx
import {
  ThemeProvider,
  useTheme,
  Button,
  Space,
} from '@aura-react-comp/design';

function App() {
  return (
    <ThemeProvider defaultTheme="light" defaultPalette="violet">
      <ThemeSwitcher />
    </ThemeProvider>
  );
}

function ThemeSwitcher() {
  const { mode, palette, toggleMode, setPalette } = useTheme();
  return (
    <Space>
      <Button onClick={toggleMode}>模式：{mode}</Button>
      <Button onClick={() => setPalette('ocean')}>海蓝 ({palette})</Button>
      <Button onClick={() => setPalette('sunset')}>日落橙</Button>
    </Space>
  );
}
```

## 生态包主题桥接

- **`@aura-react-comp/business`**：用 `BusinessProvider` 包裹子树，自动将 Aura 令牌与暗色模式桥接到 antd v6 ConfigProvider。
- **`@aura-react-comp/x`**：引入 `import '@aura-react-comp/x/style.css'` 并使用 `XProvider`（支持 `dark`、`compact`、`colorPrimary` 实时派生 `--aura-x-*` 品牌令牌）。
- **`@aura-react-comp/motion`**：引入 `import '@aura-react-comp/motion/tokens.css'`，颜色令牌自动跟随 `data-mode` × `data-palette`，时长令牌在 `prefers-reduced-motion: reduce` 下自动归零。

## 国际化（`LocaleProvider` / `useLocale`）

```tsx
import { LocaleProvider, enUS, zhCN } from '@aura-react-comp/design';

// 切换英文
<LocaleProvider locale={enUS}>
  <App />
</LocaleProvider>

// 基于当前语言做嵌套局部文案覆写
<LocaleProvider locale={{ modal: { okText: '确认提交' } }}>
  <SubSection />
</LocaleProvider>
```
