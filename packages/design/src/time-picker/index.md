---
title: TimePicker
subtitle: 时间选择器
group: 表单
category: Components
description: 零第三方库依赖的独立时间选择控件，支持 24/12 小时制、步长配置、禁用时间、国际化与防裁切 Portal 定位弹层。
order: 8
demo:
  cols: 2
toc: content
---

# TimePicker 时间选择器

用于选择或输入单个时间点，纯原生算法实现解析与格式化，弹层默认通过 Portal 挂载并自动避让视口边缘，避免被滚动或裁剪容器截断。

```tsx | pure
import { TimePicker } from '@aura-react-comp/design';
```

## 何时使用

- 表单需要录入预约时间、任务触发时刻或排班起止时间时
- 需要限制可选时间段（`disabledTime`）或按固定步长（`hourStep` / `minuteStep` / `secondStep`）选择时
- 需要在 24 小时制、12 小时制及中英文语言包之间无缝切换时

## 代码演示

<code src="./demo/basic.tsx" description="展示受控时间选择、自定义格式、12 小时制与三档尺寸配置。">基础与格式</code>
<code src="./demo/step-disabled.tsx" description="展示步长间隔、禁用指定时间段以及表单校验状态与禁用态。">步长、禁用时间与状态</code>

## API

### TimePickerProps

| 属性              | 说明                                                                     | 类型                                                                                                                                                   | 默认值       |
| ----------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ |
| value             | 当前选中时间（受控），如 `'14:30:00'`                                    | `string \| null`                                                                                                                                       | -            |
| defaultValue      | 默认选中时间（非受控）                                                   | `string \| null`                                                                                                                                       | -            |
| onChange          | 时间变化回调，清空时返回 `null`                                          | `(timeString: string \| null) => void`                                                                                                                 | -            |
| format            | 时间展示与解析格式，支持 `'HH:mm:ss'` / `'HH:mm'` / `'hh:mm:ss A'`       | `string`                                                                                                                                               | `'HH:mm:ss'` |
| use12Hours        | 是否使用 12 小时制（展示 AM/PM 时段列）                                  | `boolean`                                                                                                                                              | `false`      |
| hourStep          | 小时选项步长                                                             | `number`                                                                                                                                               | `1`          |
| minuteStep        | 分钟选项步长                                                             | `number`                                                                                                                                               | `1`          |
| secondStep        | 秒选项步长                                                               | `number`                                                                                                                                               | `1`          |
| disabledTime      | 不可选择时间配置函数                                                     | `() => { disabledHours?: () => number[]; disabledMinutes?: (hour: number) => number[]; disabledSeconds?: (hour: number, minute: number) => number[] }` | -            |
| placeholder       | 占位提示文案（缺省读取当前语言包）                                       | `string`                                                                                                                                               | -            |
| allowClear        | 是否显示一键清除按钮                                                     | `boolean`                                                                                                                                              | `true`       |
| showNow           | 是否显示面板底部「此刻」快捷按钮                                         | `boolean`                                                                                                                                              | `true`       |
| size              | 输入框尺寸（缺省继承 `ConfigProvider`）                                  | `'sm' \| 'md' \| 'lg'`                                                                                                                                 | `'md'`       |
| status            | 校验状态（缺省继承 `Form.Item` 校验状态）                                | `'default' \| 'error' \| 'warning'`                                                                                                                    | -            |
| disabled          | 是否禁用（缺省继承表单禁用态）                                           | `boolean`                                                                                                                                              | `false`      |
| readOnly          | 是否只读                                                                 | `boolean`                                                                                                                                              | `false`      |
| open              | 弹层展开状态（受控）                                                     | `boolean`                                                                                                                                              | -            |
| onOpenChange      | 弹层展开状态变化回调                                                     | `(open: boolean) => void`                                                                                                                              | -            |
| getPopupContainer | 自定义弹层挂载容器（缺省继承 `ConfigProvider` 或挂载到 `document.body`） | `(triggerNode?: HTMLElement) => HTMLElement`                                                                                                           | -            |
| className         | 自定义类名                                                               | `string`                                                                                                                                               | -            |
| style             | 自定义样式                                                               | `CSSProperties`                                                                                                                                        | -            |

继承 `Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'size'>`。
