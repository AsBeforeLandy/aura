---
title: InputNumber
subtitle: 数字输入框
group: 表单
category: Components
description: 通过鼠标点击步进按钮或键盘输入控制数值范围与精度的数字输入控件。
order: 6
demo:
  cols: 2
toc: content
---

# InputNumber 数字输入框

用于输入标准数值，支持上下界夹紧、定点精度控制、无浮点误差步进及自定义格式化与解析。

```tsx | pure
import { InputNumber } from '@aura-react-comp/design';
```

## 何时使用

- 需要录入数量、金额、比例等数值型字段并约束上下界时
- 需要精确的小数步进（如 `0.1 + 0.2 = 0.3`）与固定小数位展示时
- 需要对展示文本进行千分位、货币符号等格式化与反向解析时

## 代码演示

<code src="./demo/basic.tsx" description="基础受控输入、上下界范围约束与三档尺寸。">基础与尺寸</code>
<code src="./demo/precision.tsx" description="支持小数步长、定点精度与 formatter / parser 格式化。">精度与格式化</code>
<code src="./demo/controls.tsx" description="支持前后缀、校验状态、隐藏步进按钮以及禁用/只读态。">状态与控件配置</code>

## API

### InputNumberProps

| 属性          | 说明                                       | 类型                                                                      | 默认值      |
| ------------- | ------------------------------------------ | ------------------------------------------------------------------------- | ----------- |
| value         | 当前数值（受控）                           | `number \| null`                                                          | -           |
| defaultValue  | 默认数值（非受控）                         | `number \| null`                                                          | -           |
| onChange      | 数值变化回调                               | `(value: number \| null) => void`                                         | -           |
| min           | 最小值                                     | `number`                                                                  | -           |
| max           | 最大值                                     | `number`                                                                  | -           |
| step          | 每次增减步长（支持小数）                   | `number`                                                                  | `1`         |
| precision     | 数值定点精度（小数位数）                   | `number`                                                                  | -           |
| formatter     | 指定输入框展示值的格式化函数               | `(value: number \| string \| undefined) => string`                        | -           |
| parser        | 指定从展示值还原为数值字符串的解析函数     | `(displayValue: string \| undefined) => number \| string`                 | -           |
| controls      | 是否显示增减步进按钮                       | `boolean`                                                                 | `true`      |
| keyboard      | 是否支持键盘 `ArrowUp` / `ArrowDown` 增减  | `boolean`                                                                 | `true`      |
| changeOnWheel | 是否允许鼠标滚轮增减数值                   | `boolean`                                                                 | `false`     |
| variant       | 输入框变体样式                             | `'default' \| 'filled' \| 'bordered'`                                     | `'default'` |
| size          | 输入框尺寸                                 | `'sm' \| 'md' \| 'lg'`                                                    | `'md'`      |
| status        | 校验状态（缺省时自动联动所在 `Form.Item`） | `'default' \| 'error' \| 'warning'`                                       | -           |
| prefix        | 前缀内容（边框内）                         | `ReactNode`                                                               | -           |
| suffix        | 后缀内容（边框内）                         | `ReactNode`                                                               | -           |
| addonBefore   | 前置附加内容（边框外）                     | `ReactNode`                                                               | -           |
| addonAfter    | 后置附加内容（边框外）                     | `ReactNode`                                                               | -           |
| placeholder   | 占位提示文案                               | `string`                                                                  | -           |
| disabled      | 是否禁用                                   | `boolean`                                                                 | `false`     |
| readOnly      | 是否只读                                   | `boolean`                                                                 | `false`     |
| onStep        | 点击步进按钮或按上下键触发的回调           | `(value: number, info: { offset: number; type: 'up' \| 'down' }) => void` | -           |
| onFocus       | 聚焦回调                                   | `FocusEventHandler<HTMLInputElement>`                                     | -           |
| onBlur        | 失焦回调                                   | `FocusEventHandler<HTMLInputElement>`                                     | -           |
| className     | 自定义类名                                 | `string`                                                                  | -           |
| style         | 自定义样式                                 | `CSSProperties`                                                           | -           |

继承 `Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'size' | 'prefix' | 'min' | 'max' | 'step'>`。
