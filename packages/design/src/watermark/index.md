---
title: Watermark
subtitle: 水印
group: 反馈
category: Components
description: 给页面或局部敏感区域叠加防篡改文字或图片水印，支持多行文案、高清 DPR 绘制与 MutationObserver 保护。
order: 10
demo:
  cols: 2
toc: content
---

# Watermark 水印

在页面或指定内容容器上方平铺半透明文字或图片水印，用于版权标识、内部资料防泄密与合规审计；内置 `MutationObserver` 防篡改机制，水印节点被移除或修改样式后会自动恢复。

```tsx | pure
import { Watermark } from '@aura-react-comp/design';
```

## 何时使用

- 内部报表、合同文档或敏感数据看板需要标识访问者身份与防截屏泄密时
- 需要对页面局部区域或全屏内容叠加多行文字、公司 Logo 图片水印时
- 需要水印层完全不阻挡下方内容交互（`pointer-events: none`）且具备基础防删除能力时

## 代码演示

<code src="./demo/basic.tsx" description="在内容区域上方叠加单行品牌水印，自动适配明暗主题文字色。">基础水印</code>
<code src="./demo/multiline.tsx" description="传入字符串数组展示多行员工标识与时间戳水印。">多行文字水印</code>
<code src="./demo/custom-style.tsx" description="自定义旋转角度、间距、偏移量与字体样式。">自定义间距与字体</code>

## API

### WatermarkProps

| 属性      | 说明                                              | 类型                 | 默认值             |
| --------- | ------------------------------------------------- | -------------------- | ------------------ |
| content   | 水印文字内容，支持单行字符串或多行字符串数组      | `string \| string[]` | -                  |
| image     | 水印图片地址（加载失败时自动降级为 `content`）    | `string`             | -                  |
| width     | 单个水印单元宽度（px）                            | `number`             | `120`              |
| height    | 单个水印单元高度（px）                            | `number`             | `64`               |
| rotate    | 水印旋转角度（deg）                               | `number`             | `-22`              |
| zIndex    | 水印覆盖层层级                                    | `number`             | `9`                |
| gap       | 水印单元之间的水平与垂直间距 `[gapX, gapY]`（px） | `[number, number]`   | `[100, 100]`       |
| offset    | 水印距离容器左上角偏移 `[offsetLeft, offsetTop]`  | `[number, number]`   | `[gapX/2, gapY/2]` |
| font      | 水印文字字体样式配置                              | `WatermarkFont`      | -                  |
| inherit   | 是否允许嵌套弹层语义继承水印标记                  | `boolean`            | `true`             |
| children  | 被水印覆盖的内容                                  | `ReactNode`          | -                  |
| className | 自定义类名                                        | `string`             | -                  |
| style     | 自定义样式                                        | `CSSProperties`      | -                  |

### WatermarkFont

| 属性       | 说明                       | 类型                                          | 默认值         |
| ---------- | -------------------------- | --------------------------------------------- | -------------- |
| color      | 文字颜色（缺省读主题令牌） | `string`                                      | -              |
| fontSize   | 字号                       | `number \| string`                            | `14`           |
| fontWeight | 字重                       | `'normal' \| 'light' \| 'weight' \| number`   | `'normal'`     |
| fontStyle  | 字体风格                   | `'none' \| 'normal' \| 'italic' \| 'oblique'` | `'normal'`     |
| fontFamily | 字体族                     | `string`                                      | `'sans-serif'` |
| textAlign  | 对齐方式                   | `CanvasTextAlign`                             | `'center'`     |
