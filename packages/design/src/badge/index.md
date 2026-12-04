---
title: Badge
subtitle: 徽标数
group: 数据展示
category: Components
description: 图标右上角的徽标数字，支持多种颜色和独立使用。
order: 1
demo:
  cols: 2
toc: content
---

# Badge 徽标数

图标右上角的徽标数字，支持多种颜色和独立使用。

```tsx | pure
import { Badge } from '@aura-react-comp/design';
```

## 何时使用

- 需要在图标或文字右上角展示数字时
- 需要展示未读消息数量时
- 需要仅用小圆点提示状态更新时

## 代码演示

<code src="./demo/basic-2.tsx" description="基础用法。">基础用法</code>
<code src="./demo/standalone-2.tsx" description="独立模式。">独立模式</code>
<code src="./demo/variant-2.tsx" description="变体颜色。">变体颜色</code>
<code src="./demo/dynamic.tsx" description="动态变化。">动态变化</code>
<code src="./demo/variant.tsx" description="徽标提供多种语义化颜色。">变体颜色</code>
<code src="./demo/standalone.tsx" description="不包裹子元素时独立展示；数字超出 `overflowCount` 显示为 `N+`。">独立使用与溢出</code>
<code src="./demo/status.tsx" description="`status` 状态点模式（不计数），配合 `text` 展示状态说明。">状态点</code>

## API

### BadgeProps

| 属性          | 说明                                                      | 类型                                                             | 默认值      |
| ------------- | --------------------------------------------------------- | ---------------------------------------------------------------- | ----------- |
| count         | 徽标数字或自定义节点                                      | `number \| ReactNode`                                            | -           |
| dot           | 是否只显示小圆点                                          | `boolean`                                                        | `false`     |
| status        | 状态点模式（不计数）；设置后 `count` / `dot` 等属性不生效 | `'success' \| 'processing' \| 'error' \| 'warning' \| 'default'` | -           |
| text          | 状态点模式的说明文本                                      | `ReactNode`                                                      | -           |
| variant       | 变体颜色                                                  | `'default' \| 'success' \| 'warning' \| 'error' \| 'info'`       | `'error'`   |
| color         | 自定义徽标背景色                                          | `string`                                                         | -           |
| size          | 徽标尺寸                                                  | `'default' \| 'small'`                                           | `'default'` |
| offset        | 徽标位置偏移量 `[水平, 垂直]`                             | `[number, number]`                                               | -           |
| overflowCount | 溢出计数阈值                                              | `number`                                                         | `99`        |
| showZero      | 是否在 count 为 0 时显示                                  | `boolean`                                                        | `false`     |
| children      | 包裹的子元素                                              | `ReactNode`                                                      | -           |

### Badge.Ribbon

| 属性      | 说明           | 类型                                                                    | 默认值      |
| --------- | -------------- | ----------------------------------------------------------------------- | ----------- |
| text      | 缎带展示文案   | `ReactNode`                                                             | -           |
| placement | 缎带放置位置   | `'start' \| 'end'`                                                      | `'end'`     |
| variant   | 缎带语义变体   | `'default' \| 'primary' \| 'success' \| 'warning' \| 'error' \| 'info'` | `'primary'` |
| color     | 自定义缎带颜色 | `string`                                                                | -           |

继承 `HTMLAttributes<HTMLSpanElement>`。
