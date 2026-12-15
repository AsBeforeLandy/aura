---
title: Tour
subtitle: 漫游式引导
group: 数据展示
category: Components
description: 分步高亮页面关键区域的新手引导组件，支持 SVG 镂空遮罩、自动避让定位、键盘 ESC 关闭与焦点管理。
order: 17
demo:
  cols: 2
toc: content
---

# Tour 漫游式引导

分步向用户介绍产品核心能力与页面操作入口。当步骤绑定页面目标元素时自动绘制全屏 SVG 镂空高亮遮罩并计算最优弹出方位；未绑定目标时居中展示。

```tsx | pure
import { Tour } from '@aura-react-comp/design';
```

## 何时使用

- 新功能上线或首次进入工作台，需要串联多个核心按钮进行分步引导时
- 表单配置流程较复杂，希望通过高亮聚焦降低理解成本时
- 需要结合封面插图、步骤指示器与非模态轻量提示进行交互式导览时

## 代码演示

<code src="./demo/basic.tsx" description="绑定多个页面元素依次高亮引导，支持上一步、下一步与完成回调。">基础漫游引导</code>
<code src="./demo/placement-cover.tsx" description="为步骤添加封面内容、自定义弹出方位与主色视觉风格。">封面插图与主色风格</code>
<code src="./demo/non-modal.tsx" description="关闭遮罩层实现非模态引导，并自定义步骤指示器文案。">非模态与自定义指示器</code>

## API

### TourProps

| 属性              | 说明                                                | 类型                                            | 默认值      |
| ----------------- | --------------------------------------------------- | ----------------------------------------------- | ----------- |
| open              | 是否开启引导                                        | `boolean`                                       | `false`     |
| steps             | 引导步骤配置数组                                    | `TourStepProps[]`                               | `[]`        |
| current           | 当前处于第几步（受控，从 0 开始）                   | `number`                                        | -           |
| defaultCurrent    | 默认起始步骤（非受控，从 0 开始）                   | `number`                                        | `0`         |
| onChange          | 步骤切换回调                                        | `(current: number) => void`                     | -           |
| onClose           | 关闭引导回调（点击关闭、按 ESC 或完成最后一步触发） | `(current: number) => void`                     | -           |
| onFinish          | 点击最后一步完成按钮时触发                          | `() => void`                                    | -           |
| mask              | 是否展示 SVG 镂空遮罩层                             | `boolean`                                       | `true`      |
| type              | 引导卡片风格                                        | `'default' \| 'primary'`                        | `'default'` |
| indicatorsRender  | 自定义步骤指示器渲染函数                            | `(current: number, total: number) => ReactNode` | -           |
| zIndex            | 浮层层级                                            | `number`                                        | `1001`      |
| closeIcon         | 自定义关闭图标；传 `false` 隐藏关闭按钮             | `ReactNode \| boolean`                          | `<Close />` |
| getPopupContainer | 自定义浮层挂载容器（传 `false` 原地渲染）           | `OverlayContainer`                              | `body`      |
| className         | 自定义类名                                          | `string`                                        | -           |
| style             | 自定义样式                                          | `CSSProperties`                                 | -           |

### TourStepProps

| 属性            | 说明                                             | 类型                                                                 | 默认值     |
| --------------- | ------------------------------------------------ | -------------------------------------------------------------------- | ---------- |
| target          | 高亮目标元素（不传或返回 `null` 时居中展示）     | `(() => HTMLElement \| null) \| HTMLElement \| null`                 | -          |
| title           | 步骤标题                                         | `ReactNode`                                                          | -          |
| description     | 步骤说明内容                                     | `ReactNode`                                                          | -          |
| cover           | 顶部封面插图或自定义预览节点                     | `ReactNode`                                                          | -          |
| placement       | 卡片相对于目标元素的方位（支持 12 方位自动翻转） | `TourPlacement`                                                      | `'bottom'` |
| nextButtonProps | 下一步 / 完成按钮扩展配置                        | `{ children?: ReactNode; onClick?: () => void; disabled?: boolean }` | -          |
| prevButtonProps | 上一步按钮扩展配置                               | `{ children?: ReactNode; onClick?: () => void; disabled?: boolean }` | -          |
| mask            | 单步覆盖是否显示遮罩                             | `boolean`                                                            | -          |
| type            | 单步覆盖卡片风格                                 | `'default' \| 'primary'`                                             | -          |
