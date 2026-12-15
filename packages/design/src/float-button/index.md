---
title: FloatButton
subtitle: 悬浮按钮
group: 通用
category: Components
description: 悬浮于页面角落的全局快捷操作入口，包含单个悬浮按钮、折叠按钮组与平滑回到顶部组件。
order: 5
demo:
  cols: 2
toc: content
---

# FloatButton 悬浮按钮

固定悬浮于页面角落的高频快捷动作按钮，支持图标/文字描述、气泡提示、徽标提醒、多按钮折叠展开组（`FloatButton.Group`）以及平滑回到顶部（`FloatButton.BackTop`）。

```tsx | pure
import { FloatButton } from '@aura-react-comp/design';
```

## 何时使用

- 需要在页面任意滚动位置随时唤起客服、文档帮助、意见反馈或新建任务时
- 需要把多个低频辅助操作收拢进单个悬浮折叠按钮组以减少界面遮挡时
- 长列表或文档阅读页需要一键平滑返回页面顶部时

## 代码演示

<code src="./demo/basic.tsx" description="展示默认/主色类型、圆形/方形外观、气泡提示与数字红点徽标。">基础用法与徽标</code>
<code src="./demo/group.tsx" description="通过 FloatButton.Group 组织常驻按钮组，或配合 trigger 实现点击/悬停展开菜单。">悬浮按钮组</code>
<code src="./demo/back-top.tsx" description="监听自定义滚动容器高度并在超过阈值后自动浮现回到顶部按钮。">回到顶部</code>

## API

### FloatButtonProps

| 属性        | 说明                                         | 类型                        | 默认值      |
| ----------- | -------------------------------------------- | --------------------------- | ----------- |
| icon        | 按钮图标                                     | `ReactNode`                 | -           |
| description | 按钮描述文案                                 | `ReactNode`                 | -           |
| tooltip     | 悬停气泡提示文案                             | `ReactNode`                 | -           |
| type        | 按钮类型                                     | `'default' \| 'primary'`    | `'default'` |
| shape       | 按钮形状（在按钮组内默认继承 `Group.shape`） | `'circle' \| 'square'`      | `'circle'`  |
| href        | 点击跳转地址（设置后渲染为 `<a>` 标签）      | `string`                    | -           |
| target      | 链接打开方式，仅在 `href` 存在时生效         | `HTMLAttributeAnchorTarget` | -           |
| badge       | 右上角徽标配置（透传 `count`/`dot` 等属性）  | `FloatButtonBadgeProps`     | -           |
| onClick     | 点击事件回调                                 | `(e: MouseEvent) => void`   | -           |
| aria-label  | 无障碍名称                                   | `string`                    | -           |
| className   | 自定义类名                                   | `string`                    | -           |
| style       | 自定义样式                                   | `CSSProperties`             | -           |

### FloatButtonGroupProps

| 属性         | 说明                                | 类型                                     | 默认值      |
| ------------ | ----------------------------------- | ---------------------------------------- | ----------- |
| trigger      | 展开/收起触发方式（不传则常驻展开） | `'click' \| 'hover'`                     | -           |
| open         | 展开状态（受控）                    | `boolean`                                | -           |
| defaultOpen  | 默认展开状态（非受控）              | `boolean`                                | `false`     |
| onOpenChange | 展开状态变化回调                    | `(open: boolean) => void`                | -           |
| shape        | 按钮组内统一形状                    | `'circle' \| 'square'`                   | `'circle'`  |
| type         | 主触发按钮类型                      | `'default' \| 'primary'`                 | `'default'` |
| icon         | 折叠态主触发按钮图标                | `ReactNode`                              | `<Plus />`  |
| closeIcon    | 展开态主触发按钮图标                | `ReactNode`                              | `<Close />` |
| placement    | 子按钮菜单展开方向                  | `'top' \| 'bottom' \| 'left' \| 'right'` | `'top'`     |
| tooltip      | 主触发按钮气泡提示                  | `ReactNode`                              | -           |
| className    | 自定义类名                          | `string`                                 | -           |
| style        | 自定义样式                          | `CSSProperties`                          | -           |

### BackTopProps

继承 `Omit<FloatButtonProps, 'href' | 'target'>`。

| 属性             | 说明                                               | 类型                          | 默认值         |
| ---------------- | -------------------------------------------------- | ----------------------------- | -------------- |
| visibilityHeight | 滚动高度达到此阈值（px）后显现                     | `number`                      | `400`          |
| target           | 指定监听滚动的容器                                 | `() => HTMLElement \| Window` | `() => window` |
| duration         | 平滑回顶时长（ms），开启系统减弱动效时自动瞬时回顶 | `number`                      | `450`          |
