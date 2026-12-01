---
title: Popover
subtitle: 气泡卡片
group: 数据展示
category: Components
description: 点击或移入元素弹出气泡式卡片浮层，承载更丰富的标题与交互内容。
order: 8
demo:
  cols: 2
toc: content
---

# Popover 气泡卡片

点击、悬停或聚焦目标元素时弹出的气泡卡片，相比 `Tooltip` 适合展示更丰富的标题、描述或轻量操作。

```tsx | pure
import { Popover } from '@aura-react-comp/design';
```

## 何时使用

- 当目标元素需要展示带标题或复杂富文本内容的浮层卡片时
- 浮层内可能包含链接、按钮等可交互内容，不适合用纯文本 `Tooltip` 时
- 需要支持受控展开状态、点击外部自动关闭与按 ESC 关闭时

## 代码演示

<code src="./demo/basic.tsx" description="支持 click、hover、focus 三种触发方式。">触发方式</code>
<code src="./demo/placement.tsx" description="支持上下左右四个弹出方向以及受控关闭。">方位与受控模式</code>

## API

### PopoverProps

| 属性         | 说明                   | 类型                                     | 默认值    |
| ------------ | ---------------------- | ---------------------------------------- | --------- |
| title        | 卡片标题               | `ReactNode`                              | -         |
| content      | 卡片内容               | `ReactNode`                              | -         |
| trigger      | 触发方式               | `'click' \| 'hover' \| 'focus'`          | `'click'` |
| placement    | 弹出方位               | `'top' \| 'bottom' \| 'left' \| 'right'` | `'top'`   |
| open         | 受控展开状态           | `boolean`                                | -         |
| defaultOpen  | 非受控初始展开状态     | `boolean`                                | `false`   |
| onOpenChange | 展开状态变化回调       | `(open: boolean) => void`                | -         |
| disabled     | 是否禁用触发           | `boolean`                                | `false`   |
| arrow        | 是否展示指向箭头       | `boolean`                                | `true`    |
| className    | 自定义容器类名         | `string`                                 | -         |
| style        | 自定义容器样式         | `CSSProperties`                          | -         |
| children     | 触发目标元素（单元素） | `ReactElement`                           | -         |
