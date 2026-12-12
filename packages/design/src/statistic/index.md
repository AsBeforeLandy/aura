---
title: Statistic
subtitle: 统计数值
group: 数据展示
category: Components
description: 展示高亮统计数值与实时倒计时，支持千分位分组、小数精度、前后缀、骨架加载态与自定义格式化。
order: 13
demo:
  cols: 2
toc: content
---

# Statistic 统计数值

展示核心业务指标、统计数据及实时倒计时，内置等宽数字排版（`tabular-nums`）、千分位格式化与骨架加载占位。

```tsx | pure
import { Statistic } from '@aura-react-comp/design';
```

## 何时使用

- 需要在仪表盘、概览卡片中突出展示关键数值指标（如活跃用户数、营收、增长率）时
- 需要对数值进行千分位分隔、精度补零、自定义前后缀或自定义渲染格式时
- 需要展示活动截止、验证码过期或任务剩余时间的实时倒计时时

## 代码演示

<code src="./demo/basic.tsx" description="展示千分位分组、小数精度、前缀后缀及自定义分隔符。">基础用法</code>
<code src="./demo/card-loading.tsx" description="搭配 Card 展示涨跌趋势配色与骨架加载占位态切换。">卡片与加载态</code>
<code src="./demo/countdown.tsx" description="展示标准倒计时、含天数与毫秒格式及归零回调。">倒计时</code>

## API

### StatisticProps

| 属性             | 说明                     | 类型                                     | 默认值  |
| ---------------- | ------------------------ | ---------------------------------------- | ------- |
| title            | 数值标题                 | `ReactNode`                              | -       |
| value            | 数值内容                 | `number \| string`                       | -       |
| precision        | 小数精度位数             | `number`                                 | -       |
| decimalSeparator | 小数点符号               | `string`                                 | `'.'`   |
| groupSeparator   | 千分位分隔符             | `string`                                 | `','`   |
| prefix           | 数值前缀                 | `ReactNode`                              | -       |
| suffix           | 数值后缀                 | `ReactNode`                              | -       |
| formatter        | 自定义数值格式化渲染函数 | `(value: number \| string) => ReactNode` | -       |
| loading          | 是否展示骨架占位加载态   | `boolean`                                | `false` |
| valueStyle       | 数值区域自定义行内样式   | `CSSProperties`                          | -       |
| className        | 自定义类名               | `string`                                 | -       |
| style            | 自定义样式               | `CSSProperties`                          | -       |

继承 `Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'prefix'>`。

### CountdownProps

继承 `Omit<StatisticProps, 'value' | 'precision' | 'decimalSeparator' | 'groupSeparator' | 'onChange'>`。

| 属性     | 说明                                                                     | 类型                            | 默认值       |
| -------- | ------------------------------------------------------------------------ | ------------------------------- | ------------ |
| value    | 目标截止时间（毫秒时间戳、日期字符串或 `Date` 实例）                     | `number \| string \| Date`      | -            |
| format   | 倒计时格式模板（支持 `D/DD`、`H/HH`、`m/mm`、`s/ss`、`SSS` 与 `[转义]`） | `string`                        | `'HH:mm:ss'` |
| onFinish | 倒计时归零时触发一次的回调                                               | `() => void`                    | -            |
| onChange | 倒计时剩余毫秒数变化回调                                                 | `(remainingMs: number) => void` | -            |
