---
title: Progress
subtitle: 进度条
group: 反馈
category: Components
description: 展示操作的当前进度，支持线形、环形与仪表盘三种形态。
order: 9
demo:
  cols: 2
toc: content
---

# Progress 进度条

直观反馈文件上传、任务构建或流程审批的当前完成进度。

```tsx | pure
import { Progress } from '@aura-react-comp/design';
```

## 何时使用

- 在耗时较长的异步操作中向用户反馈百分比进度时
- 需要通过成功、异常、动态流光等视觉状态传达任务结果时
- 需要在仪表板或卡片中使用环形、仪表盘进度指示器时

## 代码演示

<code src="./demo/basic.tsx" description="线形进度条的常规、动态流光、成功、异常及尺寸用法。">线形进度条</code>
<code src="./demo/circle.tsx" description="环形与仪表盘形态，支持动态调整进度与自定义 format。">环形与仪表盘</code>
<code src="./demo/segments.tsx" description="展示渐变色 strokeColor、分段步骤 steps、双段 success 进度与仪表盘形态。">渐变、分段与仪表盘</code>

## API

### ProgressProps

| 属性        | 说明                                                         | 类型                                               | 默认值     |
| ----------- | ------------------------------------------------------------ | -------------------------------------------------- | ---------- |
| percent     | 当前进度百分比（自动夹紧 0~100，非有限数兜底 0）             | `number`                                           | `0`        |
| type        | 展示形态                                                     | `'line' \| 'circle' \| 'dashboard'`                | `'line'`   |
| status      | 状态；`percent >= 100` 且非 `exception` 时自动转为 `success` | `'normal' \| 'active' \| 'success' \| 'exception'` | `'normal'` |
| size        | 尺寸（线形为条高，环形/仪表盘为直径）                        | `'sm' \| 'md' \| number`                           | `'md'`     |
| strokeWidth | 进度条线宽（像素）                                           | `number`                                           | -          |
| strokeColor | 自定义进度条颜色（支持单色或 `{ from, to }` 渐变对象）       | `string \| { from: string; to: string }`           | -          |
| trailColor  | 自定义轨道背景色                                             | `string`                                           | -          |
| steps       | 分段进度条总步数（仅线形模式生效）                           | `number`                                           | -          |
| success     | 多段成功进度配置                                             | `{ percent: number; strokeColor?: string }`        | -          |
| showInfo    | 是否显示百分比文案或状态图标                                 | `boolean`                                          | `true`     |
| format      | 自定义进度信息格式化函数                                     | `(percent: number) => ReactNode`                   | -          |
| className   | 自定义类名                                                   | `string`                                           | -          |
| style       | 自定义样式                                                   | `CSSProperties`                                    | -          |
