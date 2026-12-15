---
title: QRCode
subtitle: 二维码
group: 数据展示
category: Components
description: 零外部依赖的纯 SVG / Canvas 二维码生成组件，内置标准 Reed-Solomon 纠错编码、中心 Logo 与状态遮罩。
order: 18
demo:
  cols: 2
toc: content
---

# QRCode 二维码

将文本或链接实时编码为标准二维码，支持矢量 SVG 与高清 Canvas 两种渲染模式、L/M/Q/H 四档纠错等级、中心品牌 Logo 嵌入以及加载中、已过期、已扫描状态覆层。

```tsx | pure
import { QRCode } from '@aura-react-comp/design';
```

## 何时使用

- 扫码登录、移动端点单或分享当前页面链接，需要前端即时生成标准二维码时
- 需要在二维码中心叠加品牌图标并自定义配色方案与纠错等级时
- 需要呈现二维码有效期倒计时、已过期刷新、加载中与扫码成功状态反馈时

## 代码演示

<code src="./demo/basic.tsx" description="输入任意链接或中文内容实时生成矢量二维码，并支持切换纠错等级。">基础与动态生成</code>
<code src="./demo/icon-color.tsx" description="自定义二维码尺寸、前景色、背景色、中心 Logo 与无边框外观。">中心图标与配色</code>
<code src="./demo/status.tsx" description="展示 loading、expired（带刷新交互）与 scanned 三种业务状态遮罩。">不同业务状态</code>

## API

### QRCodeProps

| 属性         | 说明                                                     | 类型                                              | 默认值     |
| ------------ | -------------------------------------------------------- | ------------------------------------------------- | ---------- |
| value        | 需要编码的扫描内容（URL 或任意 UTF-8 文本）              | `string`                                          | -          |
| type         | 渲染类型                                                 | `'svg' \| 'canvas'`                               | `'svg'`    |
| icon         | 中心 Logo 图片地址（建议同时将 `errorLevel` 设为 `'H'`） | `string`                                          | -          |
| size         | 二维码整体尺寸（px）                                     | `number`                                          | `160`      |
| iconSize     | 中心 Logo 尺寸（px）                                     | `number`                                          | `40`       |
| color        | 二维码前景色（缺省跟随主题文字色）                       | `string`                                          | -          |
| bgColor      | 二维码背景色（缺省跟随主题背景色）                       | `string`                                          | -          |
| bordered     | 是否显示边框                                             | `boolean`                                         | `true`     |
| errorLevel   | 纠错等级（容错率：L 7% / M 15% / Q 25% / H 30%）         | `'L' \| 'M' \| 'Q' \| 'H'`                        | `'M'`      |
| status       | 二维码业务状态                                           | `'active' \| 'expired' \| 'loading' \| 'scanned'` | `'active'` |
| onRefresh    | `status="expired"` 时点击刷新按钮回调                    | `() => void`                                      | -          |
| statusRender | 自定义非 `active` 状态覆盖层渲染                         | `(info: QRCodeStatusRenderInfo) => ReactNode`     | -          |
| aria-label   | 无障碍标签                                               | `string`                                          | -          |
| className    | 自定义类名                                               | `string`                                          | -          |
| style        | 自定义样式                                               | `CSSProperties`                                   | -          |

### 工具函数

- `generateQRMatrix(value: string, errorLevel?: QRCodeErrorLevel): boolean[][]`：纯零依赖标准 QR Code 矩阵编码函数，返回深浅模块二维布尔数组。
