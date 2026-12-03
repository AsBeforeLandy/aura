---
title: DatePicker
subtitle: 日期选择器
group: 表单
category: Components
description: 轻量零第三方日期库依赖的日期选择控件，支持格式化、范围限制、禁用日期、快捷今天与完整键盘无障碍交互。
order: 7
demo:
  cols: 2
toc: content
---

# DatePicker 日期选择器

用于选择或输入单个日期，内部采用纯原生 `Date` 算法实现 42 格月历与日期解析，不引入 `dayjs` / `date-fns` 等第三方日期库。

```tsx | pure
import { DatePicker } from '@aura-react-comp/design';
```

## 何时使用

- 表单需要录入出生日期、截止日期、筛选起止日等单日字段时
- 需要约束可选日期范围（`minDate` / `maxDate`）或禁用周末/特定日期时
- 希望在保持极小包体积的前提下获得中英文国际化与无障碍日历体验时

## 代码演示

<code src="./demo/basic.tsx" description="展示受控选择、自定义格式、清空按钮与三档尺寸配置。">基础与尺寸</code>
<code src="./demo/disabled-date.tsx" description="支持最小/最大日期范围限制、自定义 disabledDate（如禁用周末）以及状态与禁用态。">禁用日期与状态</code>

## API

### DatePickerProps

| 属性         | 说明                                      | 类型                                               | 默认值         |
| ------------ | ----------------------------------------- | -------------------------------------------------- | -------------- |
| value        | 当前选中日期（受控）                      | `Date \| string \| null`                           | -              |
| defaultValue | 默认选中日期（非受控）                    | `Date \| string \| null`                           | -              |
| onChange     | 日期变化回调                              | `(date: Date \| null, dateString: string) => void` | -              |
| format       | 展示与解析格式，支持 `YYYY` / `MM` / `DD` | `string`                                           | `'YYYY-MM-DD'` |
| placeholder  | 占位提示文案（缺省读取当前语言包）        | `string`                                           | -              |
| minDate      | 可选最小日期（含当日）                    | `Date \| string`                                   | -              |
| maxDate      | 可选最大日期（含当日）                    | `Date \| string`                                   | -              |
| disabledDate | 自定义禁用日期判断函数                    | `(date: Date) => boolean`                          | -              |
| size         | 输入框尺寸（缺省继承 `ConfigProvider`）   | `'sm' \| 'md' \| 'lg'`                             | `'md'`         |
| status       | 校验状态                                  | `'error' \| 'warning'`                             | -              |
| allowClear   | 是否显示一键清除按钮                      | `boolean`                                          | `true`         |
| disabled     | 是否禁用                                  | `boolean`                                          | `false`        |
| readOnly     | 是否只读                                  | `boolean`                                          | `false`        |
| showToday    | 是否展示底部「今天」快捷按钮              | `boolean`                                          | `true`         |
| open         | 日历浮层展开状态（受控）                  | `boolean`                                          | -              |
| onOpenChange | 浮层展开状态变化回调                      | `(open: boolean) => void`                          | -              |
| className    | 自定义类名                                | `string`                                           | -              |
| style        | 自定义样式                                | `CSSProperties`                                    | -              |

继承 `Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'size'>`。
