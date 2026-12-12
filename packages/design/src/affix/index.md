---
title: Affix
subtitle: 固钉
group: 导航
category: Components
description: 固钉组件，将导航、操作栏或按钮固定在可视区域顶部或底部，自动锁定占位宽高防止页面抖动。
order: 6
demo:
  cols: 2
toc: content
---

# Affix 固钉

将页面元素固定在可视范围的指定位置，在长页面或局部滚动区域中保持关键操作触手可及。

```tsx | pure
import { Affix } from '@aura-react-comp/design';
```

## 何时使用

- 当内容区域较长，需要始终展示顶部的筛选栏、工具栏或提交按钮时
- 当需要在滚动至特定位置后固定底部操作条时
- 当需要在局部滚动容器内对子元素执行固钉定位时

## 代码演示

<code src="./demo/basic.tsx" description="通过 `offsetTop` 与 `offsetBottom` 控制顶部与底部固钉偏移量。">顶部与底部固钉</code>
<code src="./demo/callback.tsx" description="通过 `onChange` 监听固钉固定状态翻转，动态反馈当前视觉样式。">监听固钉状态变化</code>
<code src="./demo/target.tsx" description="通过 `target` 指定局部滚动容器，使固钉效果限定于容器内部。">指定局部滚动容器</code>

## API

### AffixProps

| 属性         | 说明                                                                                 | 类型                                  | 默认值         |
| ------------ | ------------------------------------------------------------------------------------ | ------------------------------------- | -------------- |
| offsetTop    | 距离窗口或容器顶部达到指定偏移量后触发固钉（px）；与 `offsetBottom` 均未传时默认 `0` | `number`                              | `0`            |
| offsetBottom | 距离窗口或容器底部达到指定偏移量后触发固钉（px）                                     | `number`                              | -              |
| target       | 设置需要监听其滚动事件的元素                                                         | `() => Window \| HTMLElement \| null` | `() => window` |
| onChange     | 固定状态改变时触发的回调                                                             | `(affixed: boolean) => void`          | -              |
| children     | 固钉包裹的子元素                                                                     | `ReactNode`                           | -              |
| className    | 自定义外层容器类名                                                                   | `string`                              | -              |
| style        | 自定义外层容器样式                                                                   | `CSSProperties`                       | -              |
