---
title: Image
subtitle: 图片
group: 数据展示
category: Components
description: 可预览的图片展示组件，支持加载占位、失败容错兜底、全屏缩放/旋转/翻转工具栏以及多图组合切换预览。
order: 15
demo:
  cols: 2
toc: content
---

# Image 图片

用于展示可交互预览的图片资源，内置加载占位、容错兜底图、滚轮缩放、90° 旋转、水平/垂直翻转以及多图组合浏览，并完整接入 ESC 栈关闭与焦点陷阱。

```tsx | pure
import { Image } from '@aura-react-comp/design';
```

## 何时使用

- 需要展示图片并支持点击放大预览、缩放、旋转与镜像翻转操作时
- 需要为网络图片提供加载中占位元素（`placeholder`）或加载失败时的兜底图（`fallback`）时
- 需要在相册、附件列表、商品详情等场景中支持多张图片组合切换浏览（`Image.PreviewGroup`）时

## 代码演示

<code src="./demo/basic.tsx" description="展示基础图片渲染与点击打开全屏预览工具栏。">基础预览</code>
<code src="./demo/fallback-placeholder.tsx" description="展示加载失败时的兜底替换图、无兜底占位以及自定义加载占位节点。">容错兜底与占位</code>
<code src="./demo/preview-group.tsx" description="展示多图组合预览、左右按钮与键盘方向键切换，以及缩略图对应高清预览源。">多图组合预览</code>

## API

### ImageProps

| 属性          | 说明                     | 类型                                  | 默认值 |
| ------------- | ------------------------ | ------------------------------------- | ------ |
| src           | 图片地址                 | `string`                              | -      |
| alt           | 图片替代文本             | `string`                              | -      |
| width         | 图片宽度（数字默认 px）  | `number \| string`                    | -      |
| height        | 图片高度（数字默认 px）  | `number \| string`                    | -      |
| fallback      | 加载失败时的兜底图片地址 | `string`                              | -      |
| placeholder   | 加载过程中的占位节点     | `ReactNode`                           | -      |
| preview       | 预览开关或配置对象       | `boolean \| ImagePreviewConfig`       | `true` |
| onError       | 图片加载失败回调         | `ReactEventHandler<HTMLImageElement>` | -      |
| onLoad        | 图片加载完成回调         | `ReactEventHandler<HTMLImageElement>` | -      |
| rootClassName | 外层包裹容器类名         | `string`                              | -      |
| wrapperStyle  | 外层包裹容器样式         | `CSSProperties`                       | -      |
| className     | 图片元素类名             | `string`                              | -      |
| style         | 图片元素样式             | `CSSProperties`                       | -      |

继承 `Omit<ImgHTMLAttributes<HTMLImageElement>, 'placeholder' | 'width' | 'height'>`。

### ImagePreviewConfig

| 属性            | 说明                                         | 类型                         | 默认值 |
| --------------- | -------------------------------------------- | ---------------------------- | ------ |
| visible         | 受控控制预览浮层显隐                         | `boolean`                    | -      |
| onVisibleChange | 预览显隐变化回调                             | `(visible: boolean) => void` | -      |
| src             | 预览时展示的高清图地址（缺省回落为原图 src） | `string`                     | -      |
| mask            | 悬浮遮罩自定义内容                           | `ReactNode`                  | -      |
| scaleStep       | 每次缩放步长                                 | `number`                     | `0.5`  |
| minScale        | 最小缩放比例                                 | `number`                     | `0.5`  |
| maxScale        | 最大缩放比例                                 | `number`                     | `5`    |
| getContainer    | 指定预览浮层挂载的容器节点                   | `() => HTMLElement`          | -      |

### ImagePreviewGroupProps

| 属性           | 说明                                         | 类型                                                   | 默认值 |
| -------------- | -------------------------------------------- | ------------------------------------------------------ | ------ |
| items          | 预览图片地址数组（传入后直接作为预览数据源） | `string[]`                                             | -      |
| preview        | 组级预览开关或配置                           | `boolean \| Omit<ImagePreviewConfig, 'src' \| 'mask'>` | `true` |
| current        | 当前展示的图片下标（受控）                   | `number`                                               | -      |
| defaultCurrent | 初始展示的图片下标（非受控）                 | `number`                                               | `0`    |
| onChange       | 切换预览图片时的回调                         | `(current: number, prevCurrent: number) => void`       | -      |
| children       | 子节点（内部 `<Image>` 自动接入多图预览）    | `ReactNode`                                            | -      |
