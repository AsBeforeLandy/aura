---
title: Typography
subtitle: 排版
group: 通用
category: Components
description: 文本的基本格式化展示，包含 Title、Text、Paragraph 三个子组件。
order: 1
demo:
  cols: 2
toc: content
---

# Typography 排版

文本的基本格式化展示。

```tsx | pure
import { Typography, Title, Text, Paragraph } from '@aura-react-comp/design';
```

## 何时使用

- 需要展示标题、段落、行内文本等排版内容时
- 需要对文本进行加粗、删除线、标记、代码等修饰时
- 需要对长文本进行省略时

## 代码演示

<code src="./demo/basic.tsx" description="标题、文本、段落与各类修饰的总览。">基本用法</code>

<code src="./demo/title.tsx" description="通过 `Title` 组件展示 1-5 级标题，使用 `level` 属性控制级别。">标题</code>

<code src="./demo/color-variant.tsx" description="色彩变体。">色彩变体</code>

<code src="./demo/modifier.tsx" description="修饰符。">修饰符</code>

<code src="./demo/combined.tsx" description="组合使用。">组合使用</code>

<code src="./demo/paragraph.tsx" description="`Paragraph` 组件用于展示段落文本，设置 `ellipsis` 可开启单行省略。">段落与省略</code>

## API

### Typography

复合组件，包含以下静态属性：

| 属性                 | 说明     |
| -------------------- | -------- |
| Typography.Title     | 标题组件 |
| Typography.Text      | 文本组件 |
| Typography.Paragraph | 段落组件 |
| Typography.Link      | 链接组件 |

### TitleProps

| 属性     | 说明       | 类型                                                 | 默认值  |
| -------- | ---------- | ---------------------------------------------------- | ------- |
| level    | 标题级别   | `1 \| 2 \| 3 \| 4 \| 5`                              | `1`     |
| copyable | 是否可复制 | `boolean \| { text?: string; onCopy?: () => void }`  | `false` |
| editable | 是否可编辑 | `boolean \| { onChange?: (val: string) => void }`    | `false` |
| ellipsis | 是否省略   | `boolean \| { rows?: number; expandable?: boolean }` | `false` |

继承 `HTMLAttributes<HTMLHeadingElement>`。

### TextProps

| 属性      | 说明                          | 类型                                                             | 默认值      |
| --------- | ----------------------------- | ---------------------------------------------------------------- | ----------- |
| variant   | 文本色彩变体                  | `'default' \| 'secondary' \| 'success' \| 'warning' \| 'danger'` | `'default'` |
| strong    | 是否加粗（输出 `<strong>`）   | `boolean`                                                        | `false`     |
| italic    | 是否斜体（输出 `<i>`）        | `boolean`                                                        | `false`     |
| underline | 是否下划线（输出 `<u>`）      | `boolean`                                                        | `false`     |
| delete    | 是否删除线（输出 `<del>`）    | `boolean`                                                        | `false`     |
| code      | 是否代码样式（输出 `<code>`） | `boolean`                                                        | `false`     |
| keyboard  | 是否键盘样式（输出 `<kbd>`）  | `boolean`                                                        | `false`     |
| mark      | 是否高亮标记（输出 `<mark>`） | `boolean`                                                        | `false`     |
| disabled  | 是否禁用态                    | `boolean`                                                        | `false`     |
| copyable  | 是否可复制                    | `boolean \| { text?: string; onCopy?: () => void }`              | `false`     |
| editable  | 是否可编辑                    | `boolean \| { onChange?: (val: string) => void }`                | `false`     |
| ellipsis  | 是否省略                      | `boolean \| { rows?: number; expandable?: boolean }`             | `false`     |

继承 `HTMLAttributes<HTMLSpanElement>`。

### ParagraphProps

| 属性     | 说明               | 类型                                                 | 默认值  |
| -------- | ------------------ | ---------------------------------------------------- | ------- |
| ellipsis | 是否启用省略与展开 | `boolean \| { rows?: number; expandable?: boolean }` | `false` |
| copyable | 是否可复制         | `boolean \| { text?: string; onCopy?: () => void }`  | `false` |
| editable | 是否可编辑         | `boolean \| { onChange?: (val: string) => void }`    | `false` |

继承 `HTMLAttributes<HTMLParagraphElement>`。

### LinkProps

| 属性     | 说明     | 类型                                                 | 默认值  |
| -------- | -------- | ---------------------------------------------------- | ------- |
| disabled | 是否禁用 | `boolean`                                            | `false` |
| ellipsis | 是否省略 | `boolean \| { rows?: number; expandable?: boolean }` | `false` |

继承 `AnchorHTMLAttributes<HTMLAnchorElement>`。
