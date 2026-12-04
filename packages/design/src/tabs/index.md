---
title: Tabs
subtitle: 标签页
group: 数据展示
category: Components
description: 选项卡切换组件，支持多种变体和受控模式。
order: 6
demo:
  cols: 2
toc: content
---

# Tabs 标签页

选项卡切换组件，支持多种变体和受控模式。

```tsx | pure
import { Tabs } from '@aura-react-comp/design';
```

## 何时使用

- 需要在同一区域内切换不同内容时
- 需要将信息分组展示时

## 代码演示

<code src="./demo/default-variant.tsx" description="基础用法 — default 变体（底部指示器）。">基础用法 — default 变体（底部指示器）</code>
<code src="./demo/card.tsx" description="Card 变体。">Card 变体</code>
<code src="./demo/pill.tsx" description="Pill 变体。">Pill 变体</code>
<code src="./demo/controlled.tsx" description="受控模式。">受控模式</code>
<code src="./demo/size-2.tsx" description="不同尺寸。">不同尺寸</code>
<code src="./demo/variant.tsx" description="标签页提供 `default`（带指示器）、`card`、`pill` 三种变体。">变体样式</code>
<code src="./demo/size.tsx" description="标签页提供 `sm`、`md`、`lg` 三种尺寸。">尺寸</code>
<code src="./demo/keep-state.tsx" description="默认保留已访问面板的挂载状态：切走再切回，表单输入不丢失。">面板状态保留</code>

## API

### TabsProps

| 属性                   | 说明                                                                         | 类型                                                                                    | 默认值      |
| ---------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ----------- |
| defaultActiveKey       | 默认激活的 tabKey                                                            | `string`                                                                                | -           |
| activeKey              | 受控激活的 tabKey                                                            | `string`                                                                                | -           |
| items                  | 数据驱动模式的选项卡列表（优先于 children）                                  | `TabsItem[]`                                                                            | -           |
| type                   | 页签基本样式类型                                                             | `'line' \| 'card' \| 'editable-card'`                                                   | -           |
| variant                | 变体样式                                                                     | `'default' \| 'card' \| 'pill'`                                                         | `'default'` |
| tabPosition            | 页签位置                                                                     | `'top' \| 'right' \| 'bottom' \| 'left'`                                                | `'top'`     |
| centered               | 标签是否居中展示                                                             | `boolean`                                                                               | `false`     |
| tabBarExtraContent     | tab bar 上额外的元素，支持 `{ left, right }` 双侧配置                        | `ReactNode \| { left?: ReactNode; right?: ReactNode }`                                  | -           |
| onEdit                 | 新增和删除页签的回调（`type="editable-card"` 生效）                          | `(targetKey: string \| MouseEvent \| KeyboardEvent, action: 'add' \| 'remove') => void` | -           |
| hideAdd                | 是否隐藏加号按钮（`type="editable-card"` 生效）                              | `boolean`                                                                               | `false`     |
| size                   | 尺寸（继承 ConfigProvider）                                                  | `'sm' \| 'md' \| 'lg'`                                                                  | `'md'`      |
| destroyInactiveTabPane | 切换后是否销毁非激活面板；默认保留已访问面板的挂载状态（保留表单等内部状态） | `boolean`                                                                               | `false`     |
| onChange               | 切换回调                                                                     | `(key: string) => void`                                                                 | -           |

继承 `Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>`。

### TabsItem

| 属性     | 说明                               | 类型        | 默认值  |
| -------- | ---------------------------------- | ----------- | ------- |
| key      | 唯一标识                           | `string`    | -       |
| label    | 选项卡标题                         | `ReactNode` | -       |
| children | 选项卡内容                         | `ReactNode` | -       |
| icon     | 标题前置图标                       | `ReactNode` | -       |
| disabled | 是否禁用                           | `boolean`   | `false` |
| closable | `editable-card` 模式下是否允许关闭 | `boolean`   | `true`  |

### TabItemProps

| 属性     | 说明       | 类型        | 默认值  |
| -------- | ---------- | ----------- | ------- |
| tabKey   | 唯一标识   | `string`    | -       |
| title    | 选项卡标题 | `ReactNode` | -       |
| disabled | 是否禁用   | `boolean`   | `false` |
