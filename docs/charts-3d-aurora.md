---
toc: content
---

# AuroraWave3D

令牌驱动的 GLSL 3D 丝绸极光波浪场氛围背景组件。基于确定性多层正弦波叠加与自定义 WebGL1 / GLSL ES 1.00 着色器渲染液态丝绸流动与菲涅尔边缘辉光，自动响应当前 Aura 主题令牌与亮/暗双模式，适合产品 Hero 首屏、登录页、AI 工作台与数据大屏氛围背景。

与 `DandelionField`、`ParticleField` 一致，`AuroraWave3D` **自带画布**，无需外包 `Scene3D`，支持直接传入 `children` 作为叠加在极光背景之上的前景内容。

## 何时使用

- 需要贴合 Aura 双轴主题令牌（亮/暗模式 × 色板）且极具现代科技感的 3D 流动背景。
- 希望在 Hero 首屏或大屏中叠加前景标题、卡片与操作按钮，同时兼顾鼠标微视差交互。
- 需要 SSR 安全、支持 `prefers-reduced-motion` 静止降级、离屏自动暂停 GPU 渲染且在 WebGL 不可用时优雅降级为 CSS 极光渐变的开箱即用背景层。

## 代码演示

<code src="./demo/chart-3d-aurora.tsx" description="移动鼠标体验丝绸极光的微视差倾角；支持切换主题极光与多套定制三色带，以及实时切换硬件性能档位。">丝绸极光波浪场</code>

## API

### AuroraWave3DProps

| 属性            | 说明                                                   | 类型                        | 默认值   |
| --------------- | ------------------------------------------------------ | --------------------------- | -------- |
| height          | 画布高度（px）                                         | `number`                    | `360`    |
| colors          | 自定义三色极光色带；缺省自动读取 Aura 主题令牌         | `[string, string, string]`  | 主题令牌 |
| speed           | 极光流动速度系数（`0` 为静止）                         | `number`                    | `0.6`    |
| amplitude       | 波浪垂直振幅                                           | `number`                    | `1.2`    |
| frequency       | 波浪空间频率                                           | `number`                    | `1.15`   |
| interactive     | 是否开启鼠标微视差倾角交互                             | `boolean`                   | `true`   |
| performance     | 硬件性能自适应分级（自动调整网格细分、DPR 与帧率因子） | `'auto' \| 'high' \| 'low'` | `'auto'` |
| pauseWhenHidden | 容器离开视口或标签页不可见时自动暂停 WebGL 渲染        | `boolean`                   | `true`   |
| className       | 自定义附加类名                                         | `string`                    | -        |
| style           | 自定义内联样式（可覆写背景底色、圆角等）               | `React.CSSProperties`       | -        |
| children        | 叠加于极光背景之上的前景内容                           | `React.ReactNode`           | -        |

### 纯函数

| 函数                      | 用途                                                                |
| ------------------------- | ------------------------------------------------------------------- |
| `resolveAuroraPalette`    | 按亮/暗模式读取 Aura 主题令牌或校验自定义三色带，输出底色与辉光强度 |
| `resolveAuroraQuality`    | 按性能档位与设备内存/核数计算网格细分密度、DPR 上限与动画帧率因子   |
| `computeAuroraWaveHeight` | 确定性多层正弦波叠加高度模型（与 GLSL Vertex Shader 数学公式同源）  |

## 性能与无障碍

- 严格遵守 WebGL1 / GLSL ES 1.00 规范，Shader 仅在首次挂载时编译一次，颜色与主题切换原地同步 uniform，卸载时自动释放 `geometry` 与 `material` 防止显存泄漏。
- 默认开启 `pauseWhenHidden`，通过 `IntersectionObserver` 与 `document.visibilityState` 在滚出视口或切后台时将渲染循环切至 `frameloop="never"`，大幅降低多 3D 页面 GPU 占用。
- 系统开启 `prefers-reduced-motion: reduce` 时自动定格在静态极光波浪画面；装饰层自带 `aria-hidden="true"`，不影响屏幕阅读器读取前景 `children` 内容；WebGL 不可用时降级为 CSS 极光渐变。
