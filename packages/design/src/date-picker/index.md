---
title: DatePicker
subtitle: 日期选择器
group: 表单
category: Components
description: 轻量零第三方日期库依赖的日期与区间选择控件，支持日/月/季/年粒度、精确时间选择、快捷预设、Portal 防裁切与完整键盘导航。
order: 7
demo:
  cols: 2
toc: content
---

# DatePicker 日期选择器

用于选择或输入单个日期、日期时间或日期区间。内部采用纯原生 `Date` 算法实现 42 格月历、12 年一屏年份面板、12 月份面板、季度面板与时间解析，不引入第三方日期库，并通过 Portal 锚点定位彻底避免容器裁切。

```tsx | pure
import { DatePicker } from '@aura-react-comp/design';

const { RangePicker } = DatePicker;
```

## 何时使用

- 表单需要录入日期、月份、季度、年份或精确到时分秒的时间点时
- 需要选择起止日期区间（`DatePicker.RangePicker`）并搭配快捷预设项时
- 需要约束可选日期范围（`minDate` / `maxDate` / `disabledDate`）并自动联动表单校验状态时

## 代码演示

<code src="./demo/basic.tsx" description="展示受控选择、自定义格式、清空按钮与三档尺寸配置。">基础与尺寸</code>
<code src="./demo/disabled-date.tsx" description="支持最小/最大日期范围限制、自定义 disabledDate（如禁用周末）以及状态与禁用态。">禁用日期与状态</code>
<code src="./demo/range-picker.tsx" description="使用 `DatePicker.RangePicker` 选择起止日期范围，支持悬停区间预览与快捷预设。">日期范围选择</code>
<code src="./demo/picker-modes.tsx" description="支持 `date` / `month` / `quarter` / `year` 四种粒度，顶部点击年份/月份按钮可快速切换视图。">多粒度选择（月 / 季 / 年）</code>
<code src="./demo/show-time-presets.tsx" description="开启 `showTime` 选择时/分/秒并配合 `presets` 快捷预设侧栏。">日期时间与快捷预设</code>

## API

### DatePickerProps

| 属性              | 说明                                                                 | 类型                                                           | 默认值                             |
| ----------------- | -------------------------------------------------------------------- | -------------------------------------------------------------- | ---------------------------------- |
| value             | 当前选中日期（受控）                                                 | `Date \| string \| null`                                       | -                                  |
| defaultValue      | 默认选中日期（非受控）                                               | `Date \| string \| null`                                       | -                                  |
| onChange          | 日期变化回调                                                         | `(date: Date \| null, dateString: string) => void`             | -                                  |
| picker            | 选择粒度模式                                                         | `'date' \| 'month' \| 'year' \| 'quarter'`                     | `'date'`                           |
| showTime          | 是否展示时/分/秒选择列与「此刻」「确定」按钮（仅 `picker="date"`）   | `boolean`                                                      | `false`                            |
| format            | 展示与解析格式，支持 `YYYY` / `MM` / `DD` / `HH` / `mm` / `ss` / `Q` | `string`                                                       | 按 `picker` 与 `showTime` 自动推导 |
| presets           | 左侧快捷预设列表                                                     | `DatePickerPreset[]`                                           | -                                  |
| placeholder       | 占位提示文案（缺省读取当前语言包）                                   | `string`                                                       | -                                  |
| minDate           | 可选最小日期（含当日）                                               | `Date \| string`                                               | -                                  |
| maxDate           | 可选最大日期（含当日）                                               | `Date \| string`                                               | -                                  |
| disabledDate      | 自定义禁用日期判断函数                                               | `(date: Date) => boolean`                                      | -                                  |
| size              | 输入框尺寸（缺省继承 `ConfigProvider`）                              | `'sm' \| 'md' \| 'lg'`                                         | `'md'`                             |
| status            | 校验状态（缺省自动继承 `Form.Item` 校验状态）                        | `'error' \| 'warning'`                                         | -                                  |
| allowClear        | 是否显示一键清除按钮                                                 | `boolean`                                                      | `true`                             |
| disabled          | 是否禁用（缺省继承表单禁用态）                                       | `boolean`                                                      | `false`                            |
| readOnly          | 是否只读                                                             | `boolean`                                                      | `false`                            |
| showToday         | 是否展示底部「今天」快捷按钮                                         | `boolean`                                                      | `true`                             |
| open              | 日历浮层展开状态（受控）                                             | `boolean`                                                      | -                                  |
| onOpenChange      | 浮层展开状态变化回调                                                 | `(open: boolean) => void`                                      | -                                  |
| placement         | 弹层弹出方位                                                         | `AnchoredPlacement`                                            | `'bottomLeft'`                     |
| getPopupContainer | 弹层挂载容器（缺省继承 `ConfigProvider`，传 `false` 原地渲染）       | `OverlayContainer \| ((trigger?: HTMLElement) => HTMLElement)` | `body`                             |
| className         | 自定义类名                                                           | `string`                                                       | -                                  |
| style             | 自定义样式                                                           | `CSSProperties`                                                | -                                  |

继承 `Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'size'>`。

### RangePickerProps

| 属性              | 说明                                                           | 类型                                                                     | 默认值         |
| ----------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------ | -------------- |
| value             | 当前选中区间（受控）                                           | `[DatePickerValue, DatePickerValue] \| null`                             | -              |
| defaultValue      | 默认选中区间（非受控）                                         | `[DatePickerValue, DatePickerValue] \| null`                             | -              |
| onChange          | 区间变化回调                                                   | `(dates: DateRangeValue \| null, dateStrings: [string, string]) => void` | -              |
| format            | 展示与解析格式                                                 | `string`                                                                 | `'YYYY-MM-DD'` |
| placeholder       | 起止输入框占位提示文案                                         | `[string, string]`                                                       | 语言包起止文案 |
| minDate           | 可选最小日期（含当日）                                         | `Date \| string`                                                         | -              |
| maxDate           | 可选最大日期（含当日）                                         | `Date \| string`                                                         | -              |
| disabledDate      | 自定义禁用日期判断函数                                         | `(date: Date) => boolean`                                                | -              |
| presets           | 左侧区间快捷预设列表                                           | `RangePickerPreset[]`                                                    | -              |
| size              | 输入框尺寸（缺省继承 `ConfigProvider`）                        | `'sm' \| 'md' \| 'lg'`                                                   | `'md'`         |
| status            | 校验状态（缺省自动继承 `Form.Item` 校验状态）                  | `'error' \| 'warning'`                                                   | -              |
| allowClear        | 是否显示一键清除按钮                                           | `boolean`                                                                | `true`         |
| disabled          | 是否禁用（缺省继承表单禁用态）                                 | `boolean`                                                                | `false`        |
| readOnly          | 是否只读                                                       | `boolean`                                                                | `false`        |
| open              | 弹层展开状态（受控）                                           | `boolean`                                                                | -              |
| onOpenChange      | 弹层展开状态变化回调                                           | `(open: boolean) => void`                                                | -              |
| placement         | 弹层弹出方位                                                   | `AnchoredPlacement`                                                      | `'bottomLeft'` |
| getPopupContainer | 弹层挂载容器（缺省继承 `ConfigProvider`，传 `false` 原地渲染） | `OverlayContainer \| ((trigger?: HTMLElement) => HTMLElement)`           | `body`         |
| separator         | 起止输入框中间分隔符                                           | `ReactNode`                                                              | `'→'`          |
| className         | 自定义类名                                                     | `string`                                                                 | -              |
| style             | 自定义样式                                                     | `CSSProperties`                                                          | -              |
