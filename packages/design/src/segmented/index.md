---
title: Segmented
subtitle: 分段控制器
group: 数据展示
category: Components
description: 用于展示多个平级选项并允许用户快速切换单个选项的分段控件。
order: 9
demo:
  cols: 2
toc: content
---

# Segmented 分段控制器

展示多个互斥选项并在同一视觉轨道中切换，常用于视图模式、时间范围或筛选维度切换。

```tsx | pure
import { Segmented } from '@aura-react-comp/design';
```

## 何时使用

- 用于在 2~5 个平级视图或状态之间快速切换时
- 相比普通单选框，需要更紧凑、高辨识度的切换交互时
- 需要支持方向键、Home / End 键盘无障碍切换的场景

## 代码演示

<code src="./demo/basic.tsx" description="基础受控切换用法。">基础用法</code>
<code src="./demo/size-block.tsx" description="支持 sm / md / lg 三档尺寸以及 block 撑满容器宽度。">尺寸与全宽</code>
<code src="./demo/disabled.tsx" description="支持图标配置、单项禁用与整组禁用。">图标与禁用</code>

## API

### SegmentedProps

| 属性         | 说明                                 | 类型                                         | 默认值  |
| ------------ | ------------------------------------ | -------------------------------------------- | ------- |
| options      | 选项列表（字符串、数字或对象）       | `Array<string \| number \| SegmentedOption>` | `[]`    |
| value        | 当前选中值（受控）                   | `string \| number`                           | -       |
| defaultValue | 默认选中值（非受控，缺省选中第一项） | `string \| number`                           | -       |
| onChange     | 选中值变化回调                       | `(value: string \| number) => void`          | -       |
| size         | 尺寸                                 | `'sm' \| 'md' \| 'lg'`                       | `'md'`  |
| block        | 是否撑满父容器宽度                   | `boolean`                                    | `false` |
| vertical     | 是否垂直排列                         | `boolean`                                    | `false` |
| disabled     | 是否禁用全部选项                     | `boolean`                                    | `false` |
| name         | 原生表单字段名                       | `string`                                     | -       |
| className    | 自定义类名                           | `string`                                     | -       |
| style        | 自定义样式                           | `CSSProperties`                              | -       |

### SegmentedOption

| 属性      | 说明           | 类型               | 默认值  |
| --------- | -------------- | ------------------ | ------- |
| label     | 展示内容       | `ReactNode`        | -       |
| value     | 选项唯一值     | `string \| number` | -       |
| icon      | 前缀图标       | `ReactNode`        | -       |
| disabled  | 是否禁用该选项 | `boolean`          | `false` |
| className | 自定义选项类名 | `string`           | -       |

继承 `Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'>`。
