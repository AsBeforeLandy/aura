---
title: Drawer
subtitle: 抽屉
group: 反馈
category: Components
description: 屏幕边缘滑出的浮层面板，适合详情预览、侧边表单与多步骤配置。
order: 7
demo:
  cols: 2
toc: content
---

# Drawer 抽屉

屏幕边缘滑出的浮层面板，在不打断当前视图上下文的情况下承载详情展示或复杂编辑表单。

```tsx | pure
import { Drawer } from '@aura-react-comp/design';
```

## 何时使用

- 需要在当前页面右侧或边缘滑出详情面板，而不离开主列表页时
- 表单字段较多，对话框空间不足以优雅排布时
- 需要支持四个边缘方向弹出、自定义头部操作区与底部动作条时

## 代码演示

<code src="./demo/basic.tsx" description="默认从右侧滑出的基础抽屉。">基础用法</code>
<code src="./demo/placement.tsx" description="自定义四个弹出方向，搭配 extra 与 footer 操作区。">多方向与操作区</code>
<code src="./demo/nested.tsx" description="多层抽屉嵌套时通过 push 自动推开父级抽屉，支持自定义尺寸与底部操作栏。">多层嵌套与推开联动</code>

## API

### DrawerProps

| 属性           | 说明                               | 类型                                          | 默认值              |
| -------------- | ---------------------------------- | --------------------------------------------- | ------------------- |
| open           | 是否显示抽屉                       | `boolean`                                     | `false`             |
| title          | 抽屉标题                           | `ReactNode`                                   | -                   |
| placement      | 弹出方向                           | `'left' \| 'right' \| 'top' \| 'bottom'`      | `'right'`           |
| size           | 抽屉尺寸（左右为宽度，上下为高度） | `number \| string`                            | `378`               |
| zIndex         | 抽屉层级 `z-index`                 | `number`                                      | `1000`              |
| mask           | 是否显示遮罩层                     | `boolean`                                     | `true`              |
| push           | 嵌套抽屉推开距离配置，`false` 关闭 | `boolean \| { distance: number \| string }`   | `{ distance: 180 }` |
| extra          | 头部右侧额外操作区                 | `ReactNode`                                   | -                   |
| footer         | 底部区域内容                       | `ReactNode`                                   | -                   |
| closable       | 是否显示关闭按钮                   | `boolean`                                     | `true`              |
| maskClosable   | 点击遮罩层是否允许关闭             | `boolean`                                     | `true`              |
| keyboard       | 是否支持按 ESC 键关闭              | `boolean`                                     | `true`              |
| destroyOnClose | 关闭时是否销毁子元素               | `boolean`                                     | `false`             |
| onClose        | 关闭回调                           | `(e?: MouseEvent \| KeyboardEvent) => void`   | -                   |
| getContainer   | 挂载容器节点；传 `false` 原地渲染  | `HTMLElement \| (() => HTMLElement) \| false` | `body`              |
| className      | 自定义抽屉面板类名                 | `string`                                      | -                   |
| style          | 自定义抽屉面板样式                 | `CSSProperties`                               | -                   |
| children       | 抽屉主体内容                       | `ReactNode`                                   | -                   |
