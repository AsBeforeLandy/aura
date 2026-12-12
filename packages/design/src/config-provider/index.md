---
title: ConfigProvider
subtitle: 全局配置
group: 通用
category: Components
description: 为应用提供统一的主题、色板、国际化语言包与组件默认尺寸配置入口。
order: 4
demo:
  cols: 1
toc: content
---

# ConfigProvider 全局配置

组合 `ThemeProvider` 与 `LocaleProvider`，提供一站式的全局主题、色板、国际化文案及组件默认尺寸配置能力。

```tsx | pure
import {
  ConfigProvider,
  useConfig,
  useComponentSize,
} from '@aura-react-comp/design';
```

## 何时使用

- 需要在应用根节点统一配置明暗主题、品牌色板、国际化语言包与组件默认尺寸时
- 需要在局部子树覆写语言包或表单控件尺寸，同时保持外层其他配置不变时
- 需要通过 `useConfig()` 或 `useComponentSize()` 在自定义业务组件中读取全局配置时

## 代码演示

<code src="./demo/basic.tsx" description="一站式切换语言包、明暗主题、品牌色板与组件默认尺寸。">基础用法</code>
<code src="./demo/scoped.tsx" description="通过 scoped 将局部明暗主题与色板隔离在子树内，不污染外部页面，同时演示 componentDisabled 全局表单禁用。">局部主题隔离与全局禁用</code>

## API

### ConfigProviderProps

| 属性              | 说明                                                              | 类型                                         | 默认值       |
| ----------------- | ----------------------------------------------------------------- | -------------------------------------------- | ------------ |
| locale            | 国际化语言包，支持完整语言包或局部文案覆写                        | `AuraLocale \| DeepPartialLocale`            | `zhCN`       |
| theme             | 受控明暗主题模式                                                  | `'light' \| 'dark'`                          | -            |
| defaultTheme      | 非受控明暗主题初始值                                              | `'light' \| 'dark'`                          | `'light'`    |
| palette           | 受控品牌色板                                                      | `'violet' \| 'ocean' \| 'sunset'`            | -            |
| defaultPalette    | 非受控品牌色板初始值                                              | `'violet' \| 'ocean' \| 'sunset'`            | `'violet'`   |
| size              | 全局默认组件尺寸（组件显式传入时优先生效）                        | `'sm' \| 'md' \| 'lg'`                       | -            |
| componentDisabled | 全局默认组件禁用态（优先级低于组件自身 `disabled` 属性）          | `boolean`                                    | -            |
| direction         | 文本与布局方向                                                    | `'ltr' \| 'rtl'`                             | `'ltr'`      |
| getPopupContainer | 全局弹层挂载容器解析函数                                          | `(triggerNode?: HTMLElement) => HTMLElement` | -            |
| scoped            | 将主题属性限制在局部子树容器内，不改写 `document.documentElement` | `boolean`                                    | 嵌套自动开启 |
| children          | 子节点                                                            | `ReactNode`                                  | -            |

### Hooks

- `useConfig(): ConfigContextValue` — 读取当前 `{ size, locale, theme, palette }`
- `useComponentSize(): ComponentSize | undefined` — 仅读取当前全局默认尺寸，未配置时返回 `undefined`
