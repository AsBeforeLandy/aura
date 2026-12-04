---
title: Dropdown
subtitle: 下拉菜单
group: 导航
category: Components
description: 向下弹出的列表，包含一组动作或选项。
order: 4
demo:
  cols: 2
toc: content
---

# Dropdown 下拉菜单

向下弹出的列表，包含一组动作或选项。

```tsx | pure
import { Dropdown } from '@aura-react-comp/design';
```

## 何时使用

- 需要展示一组操作或选项时
- 包裹在元素上，hover 或点击触发

## 代码演示

<code src="./demo/click-trigger.tsx" description="基础用法 - 点击触发。">基础用法 - 点击触发</code>
<code src="./demo/hover-trigger.tsx" description="悬停触发。">悬停触发</code>
<code src="./demo/placement.tsx" description="支持 top、bottom、left、right 及 topLeft 等八个方向。">弹出方向</code>
<code src="./demo/arrow.tsx" description="通过 arrow 属性控制是否显示箭头。">箭头</code>
<code src="./demo/disabled-item.tsx" description="包含禁用项。">包含禁用项</code>

## API

### DropdownProps

| 属性              | 说明                                | 类型                                                                                                                                                             | 默认值     |
| ----------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| menu              | 菜单项列表（必填）                  | `DropdownMenuItem[]`                                                                                                                                             | -          |
| trigger           | 触发方式                            | `'hover' \| 'click' \| 'contextMenu'`                                                                                                                            | `'hover'`  |
| placement         | 弹出方位（12 方位，自动防裁切翻转） | `'top' \| 'topLeft' \| 'topRight' \| 'bottom' \| 'bottomLeft' \| 'bottomRight' \| 'left' \| 'leftTop' \| 'leftBottom' \| 'right' \| 'rightTop' \| 'rightBottom'` | `'bottom'` |
| open              | 受控展开状态                        | `boolean`                                                                                                                                                        | -          |
| defaultOpen       | 非受控初始展开状态                  | `boolean`                                                                                                                                                        | `false`    |
| onOpenChange      | 展开状态变化回调                    | `(open: boolean) => void`                                                                                                                                        | -          |
| arrow             | 是否显示箭头                        | `boolean`                                                                                                                                                        | `false`    |
| disabled          | 是否禁用                            | `boolean`                                                                                                                                                        | `false`    |
| getPopupContainer | 弹层挂载容器，传 `false` 原地渲染   | `HTMLElement \| ((triggerNode?: HTMLElement) => HTMLElement) \| false`                                                                                           | -          |
| onMenuClick       | 菜单项点击回调                      | `(key: string) => void`                                                                                                                                          | -          |
| children          | 触发元素（必填）                    | `ReactElement`                                                                                                                                                   | -          |

继承 `HTMLAttributes<HTMLDivElement>`。

### DropdownMenuItem

| 属性     | 说明                 | 类型                  | 默认值   |
| -------- | -------------------- | --------------------- | -------- |
| key      | 菜单项唯一标识       | `string`              | -        |
| type     | 菜单项类型（分隔线） | `'item' \| 'divider'` | `'item'` |
| label    | 显示内容             | `ReactNode`           | -        |
| icon     | 菜单项前缀图标       | `ReactNode`           | -        |
| disabled | 是否禁用             | `boolean`             | `false`  |
| danger   | 是否为危险操作       | `boolean`             | `false`  |
| children | 多级子菜单配置       | `DropdownMenuItem[]`  | -        |
