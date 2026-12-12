---
title: Skeleton
subtitle: 骨架屏
group: 反馈
category: Components
description: 在需要等待加载内容的位置提供一个占位图形组合，降低等待焦虑。
order: 8
demo:
  cols: 2
toc: content
---

# Skeleton 骨架屏

在内容尚未就绪的位置展示结构化的占位图形组合，并支持独立原子占位子组件。

```tsx | pure
import { Skeleton } from '@aura-react-comp/design';
```

## 何时使用

- 网络请求较慢、需要长列表或详情卡片首屏占位时
- 相比局部 `Spin`，更希望提前勾勒页面信息骨架以减少布局跳动时
- 需要单独拼装头像、按钮、输入框或图片占位块时

## 代码演示

<code src="./demo/basic.tsx" description="组合骨架屏，支持头像、圆角与加载态切换。">基础用法</code>
<code src="./demo/elements.tsx" description="使用 Skeleton.Button / Avatar / Input / Image 自由拼装占位布局。">独立占位子组件</code>
<code src="./demo/active-node.tsx" description="通过 active 开关控制波浪流光动效，并结合 Skeleton.Node 自由组合自定义卡片骨架布局。">动效开关与自定义节点</code>

## API

### SkeletonProps

| 属性      | 说明                                          | 类型                                      | 默认值  |
| --------- | --------------------------------------------- | ----------------------------------------- | ------- |
| loading   | 是否处于加载态；`false` 时直接渲染 `children` | `boolean`                                 | `true`  |
| active    | 是否开启流光骨架动效                          | `boolean`                                 | `true`  |
| avatar    | 是否显示头像占位或传入配置                    | `boolean \| SkeletonAvatarProps`          | `false` |
| title     | 是否显示标题占位或传入配置                    | `boolean \| { width?: number \| string }` | `true`  |
| paragraph | 是否显示段落占位或传入配置                    | `boolean \| SkeletonParagraphProps`       | `true`  |
| round     | 标题与段落是否圆角胶囊展示                    | `boolean`                                 | `false` |
| className | 自定义类名                                    | `string`                                  | -       |
| style     | 自定义样式                                    | `CSSProperties`                           | -       |
| children  | 加载完成后的实际内容                          | `ReactNode`                               | -       |

### Skeleton.Avatar / Skeleton.Button / Skeleton.Input / Skeleton.Image / Skeleton.Node

| 子组件            | 关键属性                                                                                                                     |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `Skeleton.Avatar` | `active?: boolean`、`size?: 'sm' \| 'md' \| 'lg' \| number`、`shape?: 'circle' \| 'square'`                                  |
| `Skeleton.Button` | `active?: boolean`、`size?: 'sm' \| 'md' \| 'lg'`、`shape?: 'default' \| 'circle' \| 'round' \| 'square'`、`block?: boolean` |
| `Skeleton.Input`  | `active?: boolean`、`size?: 'sm' \| 'md' \| 'lg'`、`block?: boolean`                                                         |
| `Skeleton.Image`  | `active?: boolean`、`width?: number \| string`、`height?: number \| string`                                                  |
| `Skeleton.Node`   | `active?: boolean`、`fullSize?: boolean`、`width?: number \| string`、`height?: number \| string`、`children?: ReactNode`    |
