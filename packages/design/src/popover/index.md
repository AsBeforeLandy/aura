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
<code src="./demo/trigger.tsx" description="演示 hover、click、focus 三种触发方式（含移入延迟与输入框聚焦），以及受控 open 状态管理。">触发方式与受控展开</code>

## API

### PopoverProps

| 属性              | 说明                                | 类型                                                                                                                                                             | 默认值    |
| ----------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| title             | 卡片标题                            | `ReactNode`                                                                                                                                                      | -         |
| content           | 卡片内容                            | `ReactNode`                                                                                                                                                      | -         |
| trigger           | 触发方式                            | `'click' \| 'hover' \| 'focus'`                                                                                                                                  | `'click'` |
| placement         | 弹出方位（12 方位，自动防裁切翻转） | `'top' \| 'topLeft' \| 'topRight' \| 'bottom' \| 'bottomLeft' \| 'bottomRight' \| 'left' \| 'leftTop' \| 'leftBottom' \| 'right' \| 'rightTop' \| 'rightBottom'` | `'top'`   |
| open              | 受控展开状态                        | `boolean`                                                                                                                                                        | -         |
| defaultOpen       | 非受控初始展开状态                  | `boolean`                                                                                                                                                        | `false`   |
| onOpenChange      | 展开状态变化回调                    | `(open: boolean) => void`                                                                                                                                        | -         |
| mouseEnterDelay   | 鼠标移入后延迟展开（毫秒）          | `number`                                                                                                                                                         | `0`       |
| mouseLeaveDelay   | 鼠标移出后延迟关闭（毫秒）          | `number`                                                                                                                                                         | `100`     |
| disabled          | 是否禁用触发                        | `boolean`                                                                                                                                                        | `false`   |
| arrow             | 是否展示指向箭头                    | `boolean`                                                                                                                                                        | `true`    |
| getPopupContainer | 弹层挂载容器，传 `false` 原地渲染   | `HTMLElement \| ((triggerNode?: HTMLElement) => HTMLElement) \| false`                                                                                           | -         |
| className         | 自定义容器类名                      | `string`                                                                                                                                                         | -         |
| style             | 自定义容器样式                      | `CSSProperties`                                                                                                                                                  | -         |
| children          | 触发目标元素（单元素）              | `ReactElement`                                                                                                                                                   | -         |
