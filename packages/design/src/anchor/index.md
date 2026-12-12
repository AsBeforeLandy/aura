---
title: Anchor
subtitle: 锚点
group: 导航
category: Components
description: 页内锚点导航组件，支持多级嵌套目录、水平与垂直布局、按帧合并的滚动高亮联动与平滑滚动定位。
order: 5
demo:
  cols: 1
toc: content
---

# Anchor 锚点

用于跳转到页面指定位置并实时反馈当前阅读进度的目录导航组件。

```tsx | pure
import { Anchor } from '@aura-react-comp/design';
```

## 何时使用

- 长文档、表单分组页或详情页需要提供侧边或顶部章节快速跳转时
- 需要随滚动实时高亮当前所处段落，帮助用户感知阅读位置时
- 需要在局部滚动容器内独立联动目录导航时

## 代码演示

<code src="./demo/basic.tsx" description="竖排多级嵌套目录，配合 `getContainer` 与局部滚动容器联动。">竖排多级目录与容器联动</code>
<code src="./demo/horizontal.tsx" description="设置 `direction=&quot;horizontal&quot;` 展示水平横向导航条。">水平横向锚点</code>
<code src="./demo/custom-click.tsx" description="通过 `onClick` 拦截跳转行为，配合 `offsetTop` 与 `replace` 定制交互。">拦截点击与自定义偏移</code>

## API

### AnchorProps

| 属性             | 说明                                                         | 类型                                                                             | 默认值         |
| ---------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------- | -------------- |
| items            | 锚点目录数据项，支持通过 `children` 嵌套多级目录             | `AnchorLinkItemProps[]`                                                          | `[]`           |
| direction        | 锚点导航方向                                                 | `'vertical' \| 'horizontal'`                                                     | `'vertical'`   |
| affix            | 是否开启粘性吸顶定位                                         | `boolean`                                                                        | `true`         |
| offsetTop        | 吸顶时距离容器顶部的偏移量（px）                             | `number`                                                                         | `0`            |
| bounds           | 锚点区域边界容差（px），用于滚动高亮判定                     | `number`                                                                         | `5`            |
| targetOffset     | 滚动定位与高亮判定的目标偏移量（px），缺省回退至 `offsetTop` | `number`                                                                         | -              |
| getContainer     | 指定监听滚动的容器                                           | `() => HTMLElement \| Window`                                                    | `() => window` |
| getCurrentAnchor | 自定义当前高亮的锚点 `href`                                  | `(activeLink: string) => string`                                                 | -              |
| replace          | 点击页内锚点时是否使用 `history.replaceState` 替换历史记录   | `boolean`                                                                        | `false`        |
| onChange         | 当前高亮锚点变化时触发的回调                                 | `(currentActiveLink: string) => void`                                            | -              |
| onClick          | 点击锚点链接时触发的回调                                     | `(e: MouseEvent<HTMLElement>, link: { title: ReactNode; href: string }) => void` | -              |
| className        | 自定义根容器类名                                             | `string`                                                                         | -              |
| style            | 自定义根容器样式                                             | `CSSProperties`                                                                  | -              |

### AnchorLinkItemProps

| 属性      | 说明                           | 类型                    | 默认值 |
| --------- | ------------------------------ | ----------------------- | ------ |
| key       | 唯一标识键                     | `React.Key`             | -      |
| href      | 锚点链接地址（如 `#overview`） | `string`                | -      |
| title     | 链接展示标题                   | `ReactNode`             | -      |
| target    | 链接打开方式                   | `string`                | -      |
| children  | 子级嵌套锚点列表               | `AnchorLinkItemProps[]` | -      |
| className | 自定义该链接项类名             | `string`                | -      |
