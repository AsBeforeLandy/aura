---
title: XProvider
subtitle: AI 组件主题与上下文容器
group:
  title: 主题桥接
  order: 400
category: Components
description: 零 AntD 强依赖的 AI 组件主题与上下文容器，在子树作用域统一管理暗色、紧凑密度、主色实时派生与语言包。
order: 0
toc: content
---

# XProvider AI 组件主题与上下文容器

`@aura-react-comp/x` 是面向全 React 生态的 Agentic UI 套件——**零 AntD 强依赖、仅需 React ≥ 18 即可独立安装使用**。`XProvider` 是它的主题与上下文容器：在子树作用域上直接管理暗色模式（`data-theme="dark"`）、紧凑密度（`aura-x-provider--compact`）、`colorPrimary` 实时派生的 `--aura-x-*` CSS 变量，以及轻量的 `XLocale` 上下文（`useXContext()`）。

## 完整对话页

下面是一个可直接交互的完整对话页：空态引导（Welcome + Prompts）→ 提问 → 逐字流式
回复 → Markdown 渲染。回复由前端模拟（**无需 API Key**），用来直观展示 `useXChat`
与 `Bubble.List` / `Sender` / `Welcome` / `Prompts` 的协作方式。

<code src="./demo/showcase.tsx" description="点提示词或直接输入，观察逐字流式写入与 Markdown 渲染；生成中可点停止。">完整对话页</code>

## RICH 范式全貌

一条 assistant 消息可以叠齐四段能力：**确认**（`Think` 思考过程 + `ThoughtChain` 推理链）
与**反馈**（`Sources` 引用来源 + `Actions` 操作组）。下面的示例把五个组件组合成
一条完整的「深度回答」消息——思考面板与推理链都可展开查看。

<code src="./demo/rich-paradigm.tsx" description="Think 折叠思考 → ThoughtChain 四步推理 → Bubble 回答 → Sources 来源 → Actions 操作组。">RICH 范式全貌</code>

## 组件总览

按 RICH 交互范式分阶段组织：

| 阶段 | 组件                                                                                                                                                                                                                                                                           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 交互 | [`Bubble`](/x-components/bubble)（消息气泡）、[`Sender`](/x-components/sender)（输入框）、[`Attachments`](/x-components/attachments)（附件条）、[`FileCard`](/x-components/file-card)（文件卡片）、[`Folder`](/x-components/folder)（文件树）                                  |
| 引导 | [`Welcome`](/x-components/welcome)、[`Prompts`](/x-components/prompts)、[`Suggestion`](/x-components/suggestion)                                                                                                                                                               |
| 推理 | [`Think`](/x-components/think)（单段思考）、[`ThoughtChain`](/x-components/thought-chain)（多步思维链）                                                                                                                                                                        |
| 反馈 | [`Actions`](/x-components/actions)（消息操作组）、[`MarkdownContent`](/x-components/markdown-content)（安全渲染）、[`Sources`](/x-components/sources)（来源引用）、[`CodeHighlighter`](/x-components/code-highlighter)（代码高亮）、[`Mermaid`](/x-components/mermaid)（图表） |
| 会话 | [`Conversations`](/x-components/conversations)（会话管理）                                                                                                                                                                                                                     |
| 数据 | [`useXStream`](/x-components/use-x-stream)、[`useXChat`](/x-components/use-x-chat)、[`XNotification`](/x-components/notification)（系统通知）                                                                                                                                  |

## 对标 Ant Design X

`@aura-react-comp/x` 以 [`@ant-design/x`](https://x.ant.design) 的组件划分为蓝本，
官方组件已**全部覆盖**：

| 主流对话库组件  | `@aura-react-comp/x` 对应           | 状态      |
| --------------- | ----------------------------------- | --------- |
| Bubble          | `Bubble` / `Bubble.List`            | ✅ 已实现 |
| Conversations   | `Conversations`                     | ✅ 已实现 |
| Welcome         | `Welcome`                           | ✅ 已实现 |
| Prompts         | `Prompts`                           | ✅ 已实现 |
| Think           | `Think`                             | ✅ 已实现 |
| ThoughtChain    | `ThoughtChain`                      | ✅ 已实现 |
| Attachments     | `Attachments` + `FileCard`          | ✅ 已实现 |
| Sender          | `Sender`                            | ✅ 已实现 |
| Suggestion      | `Suggestion`                        | ✅ 已实现 |
| Actions         | `Actions`                           | ✅ 已实现 |
| FileCard        | `FileCard`                          | ✅ 已实现 |
| Notification    | `XNotification` / `useNotification` | ✅ 已实现 |
| Sources         | `Sources`                           | ✅ 已实现 |
| CodeHighlighter | `CodeHighlighter`                   | ✅ 已实现 |
| Folder          | `Folder`                            | ✅ 已实现 |
| Mermaid         | `Mermaid`                           | ✅ 已实现 |
| XProvider       | `XProvider`                         | ✅ 已实现 |

实现上有三处**刻意的取舍**，不是遗漏：

1. **代码高亮的配色**用 `var(--aura-*)` 令牌而非固定主题对象（主流对话库用
   `highlightProps` 透传 react-syntax-highlighter），换来亮暗主题自动跟随；
2. **Mermaid 的类型不硬依赖 mermaid 包**——`MermaidConfig` 是宽松签名，
   这样未安装 mermaid 的消费方也能正常 `import`。
3. **Notification 是系统通知**（`window.Notification`），不是页面内消息条；
   页面内提示请用 `@aura-react-comp/design` 的 `Notification` / `Message`。

> 运行时（主流对话库的 `XRequest` / `XStream` / `useXAgent`）在本库由
> [`useXStream`](/x-components/use-x-stream) 与 [`useXChat`](/x-components/use-x-chat) 承担：
> 传输细节由 `fetch` + 注入式 `onRequest` 掌控，不绑定特定服务商。

## 何时使用

- 任意 React 项目（Next.js、Vite、Remix 等）需要接入 AI 对话界面，**无需安装 Ant Design**，开箱即享暗色、紧凑密度与动态主色；
- 需要为局部 AI 对话区域单独切换暗色模式、紧凑间距或品牌主色而不影响页面其余部分时；
- 页面同时存在外部 UI 框架（如 Ant Design / `@aura-react-comp/business`）与 AI 对话组件，希望复用同一份纯数据主题配置（`buildXThemeConfig`）时。

## 代码演示

### 主色即时生效

`colorPrimary` 会实时派生 `--aura-x-*` 品牌变量，作用于气泡、高亮与焦点环。切换色板观察 AI 气泡与输入框的变化：

<code src="./demo/basic.tsx" description="切换主题主色，AI 气泡 / 输入框即时跟随。">主题主色</code>

### 独立接入应用（零 AntD 依赖）

将应用或局部面板包裹在 `XProvider` 内，即可生效暗色、紧凑密度与主色派生；任意子组件可通过 `useXContext()` 读取当前配置。下例中的 `YourAIChatApp` 为你的应用组件占位（`| pure` 表示静态代码，不做 live demo）：

```tsx | pure
import React from 'react';
import { XProvider } from '@aura-react-comp/x';

export default () => (
  <XProvider dark compact colorPrimary="#2563eb" locale={{ locale: 'zh-CN' }}>
    <YourAIChatApp />
  </XProvider>
);
```

### 可选：与 Ant Design 协同主题

`@aura-react-comp/x` 本身完全不依赖 `antd`。若你的项目同时使用 Ant Design，可借助 `buildXThemeConfig` 产出的纯数据对象，把 `algorithmNames`（`'default'` / `'dark'` / `'compact'`）映射到宿主的 `theme.defaultAlgorithm` / `darkAlgorithm` / `compactAlgorithm`，并将 `token` 透传给外部 `ConfigProvider`：

```tsx | pure
import React from 'react';
import { XProvider, buildXThemeConfig } from '@aura-react-comp/x';

// 纯数据配置，不依赖任何第三方运行时
const xTheme = buildXThemeConfig({
  dark: true,
  compact: true,
  colorPrimary: '#2563eb',
});

// xTheme = {
//   dark: true,
//   compact: true,
//   algorithmNames: ['dark', 'compact'],
//   token: { colorPrimary: '#2563eb', colorLink: '#2563eb', ... },
// }
// 若宿主项目使用 Ant Design，可将 xTheme.algorithmNames 映射为对应算法函数，
// 并把 xTheme.token 传入外层 ConfigProvider，内层包裹 <XProvider dark compact colorPrimary="#2563eb" /> 即可同步主题。
export default () => (
  <XProvider
    dark={xTheme.dark}
    compact={xTheme.compact}
    colorPrimary={xTheme.token.colorPrimary}
  >
    <YourAIChatApp />
  </XProvider>
);
```

## API

### XProviderProps

| 参数         | 说明                                                               | 类型            | 默认值                      |
| ------------ | ------------------------------------------------------------------ | --------------- | --------------------------- |
| dark         | 暗色模式：在子树容器挂载 `data-theme="dark"`                       | `boolean`       | `false`                     |
| compact      | 紧凑模式：在子树容器挂载 `aura-x-provider--compact` 紧凑密度作用域 | `boolean`       | `false`                     |
| colorPrimary | 主题主色；显式传入时实时派生 `--aura-x-*` 变量，缺省跟随全局双轴   | `string`        | 运行时 `--aura-primary-700` |
| locale       | 轻量语言包对象（纯对象结构，无需外部语言包依赖）                   | `XLocale`       | `{ locale: 'zh-CN' }`       |
| className    | 自定义容器类名                                                     | `string`        | -                           |
| style        | 自定义容器样式                                                     | `CSSProperties` | -                           |

### useXContext

子组件调用 `useXContext()` 可读取 `{ dark, compact, colorPrimary, locale, themeConfig }`；未包裹 `XProvider` 时返回默认亮色中文配置。

### buildXThemeConfig(options?)

纯数据工具函数，不引入任何第三方运行时。接收 `{ dark?, compact?, colorPrimary?, semantic? }`，返回 `{ dark, compact, algorithmNames, token }`，便于单测、Storybook 或按需桥接外部主题系统。

## 注意事项

- `@aura-react-comp/x` **零 AntD 强依赖**，未安装 `antd` 的消费项目可零报错加载并全功能运行（包含 SSR）。
- 未显式传入 `colorPrimary` 时，不向容器注入行内 `--aura-x-*` 变量，直接继承 `@aura-react-comp/design/style.css` 的全局双轴主题；`XProvider` 仍会监听 `<html>` 的 `data-mode` / `data-palette` / `data-theme` 变化以更新 `useXContext()` 中的运行时主色。
- `compact` 模式下会在作用域内局部覆写 `--aura-spacing-*`、`--aura-font-size-*` 与 `--aura-radius-*` 令牌，子组件自动响应，无需逐个传尺寸参数。

## 样式引入

本包的交互控件复用 `@aura-react-comp/design` 的 `Button` / `Textarea` 等基础组件，
因此**需要同时引入两套样式**（顺序不可颠倒）：

```ts
import '@aura-react-comp/design/style.css';
import '@aura-react-comp/x/style.css';
```
