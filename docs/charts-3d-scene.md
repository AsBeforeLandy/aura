---
toc: content
---

# Scene3D

画布容器，收敛了所有 3D 渲染的基础设施：容器自适应（ResizeObserver）、硬件性能自适应分级与离屏自动暂停、相机与三点光照预设、视角控制、WebGL 降级。

## 代码演示

<code src="./demo/chart-3d-inspection.tsx" description="巡检模式：低角度自动环绕（inspection 预设），无需操作即可持续展示三维结构；柱体错峰生长入场。">视角预设</code>

<code src="./demo/chart-3d-scene-controls.tsx" description="开启 showCameraControls 在画布右下角展示毛玻璃视角预设按钮条，点击后阻尼平滑过渡相机，手动拖拽立即交还控制权。">交互视角预设与复位</code>

## API

### Scene3DProps

| 属性                 | 说明                                                             | 类型                                            | 默认值                   |
| -------------------- | ---------------------------------------------------------------- | ----------------------------------------------- | ------------------------ |
| height               | 画布高度                                                         | `number`                                        | `360`                    |
| preset               | 视角预设（场景模板）                                             | `'default' \| 'inspection' \| 'top' \| 'front'` | `'default'`              |
| cameraPosition       | 相机位置（覆盖预设）                                             | `[number, number, number]`                      | 取预设                   |
| autoRotate           | 自动旋转（覆盖预设）                                             | `boolean`                                       | 取预设                   |
| autoRotateSpeed      | 自动旋转速度（覆盖预设）                                         | `number`                                        | 取预设                   |
| enableRotate         | 允许拖转 / 缩放视角                                              | `boolean`                                       | `true`                   |
| showCameraControls   | 是否在画布右下角显示毛玻璃视角预设与复位按钮条                   | `boolean`                                       | `false`                  |
| cameraPresets        | 自定义视角预设按钮列表；缺省使用内置 4 组经典预设                | `CameraPresetOption[]`                          | `DEFAULT_CAMERA_PRESETS` |
| onCameraPresetChange | 点击切换视角预设按钮时的回调（返回规范化后的目标预设配置）       | `(preset: CameraPresetOption) => void`          | -                        |
| performance          | 硬件性能自适应分级（低配温和降级，`low` 锁定 1x DPR 并关抗锯齿） | `'auto' \| 'high' \| 'low'`                     | `'auto'`                 |
| pauseWhenHidden      | 容器离开视口或标签页不可见时自动暂停 WebGL 渲染循环              | `boolean`                                       | `true`                   |

### CameraPresetOption

```ts
interface CameraPresetOption {
  /** 唯一标识（内置：'reset' | 'isometric' | 'front' | 'top'） */
  key: string;
  /** 按钮展示文案 */
  label: string;
  /** 目标相机位置 [x, y, z] */
  position: [number, number, number];
  /** 目标观察中心 [x, y, z]，默认 [0, 0, 0] */
  target?: [number, number, number];
  /** 无障碍按钮标签，缺省按 label 生成 */
  ariaLabel?: string;
}
```

SSR 安全：未测量到容器尺寸前不会创建 WebGL 上下文，服务端渲染只输出占位容器与无副作用的 HTML 控件。

## 视角预设与复位控件

大屏与汇报场景里，3D 图表常见两类需求：

1. **展示态巡检**：通过 `preset="inspection"` 自动低角度环绕，无需用户操作即可持续展示三维结构：

| 预设         | 相机       | 行为                               |
| ------------ | ---------- | ---------------------------------- |
| `default`    | 斜视角     | 静态，适合交互分析                 |
| `inspection` | 低角度环绕 | **自动旋转**，转速更快，巡检展示态 |
| `top`        | 正俯视     | 看平面分布，避免透视遮挡           |
| `front`      | 正视图     | 当「图表」用，接近 2D 阅读习惯     |

所有预设统一把 `maxPolarAngle` 限制在 `π/2.05`——不允许钻到地面以下，避免柱底朝上、文字镜像。显式传 `cameraPosition` / `autoRotate` / `autoRotateSpeed` 可覆盖预设的单项配置。

2. **交互态快捷切换**：开启 `showCameraControls` 后，画布右下角（避开右上角图例）会渲染全 Aura 设计令牌（`var(--aura-*)`）驱动的毛玻璃悬浮按钮条，内置 `DEFAULT_CAMERA_PRESETS`（复位 `reset`、等轴测 `isometric`、正视 `front`、俯视 `top`）：
   - 点击任意预设时，内置相机控制器会在 `useFrame` 中以帧率无关指数阻尼平滑插值相机位置与观察点（尊重 `prefers-reduced-motion`）；
   - 当用户按下鼠标或触控板手动拖拽 `OrbitControls` 时，控制器会**立即中止插值交出控制权**，绝不与用户抢视角；
   - 未自定义 `cameraPresets` 时，「复位」按钮自动对齐当前场景的初始 `cameraPosition`；也可通过 `resolveCameraPreset` 纯函数在外部复用预设解析逻辑。

## Tooltip3D（统一 2D 毛玻璃悬浮提示框）

`Scene3D` 内部已统一采用 `Tooltip3D` 原语承载所有 3D 图表的悬停提示框，同时也作为公开原语导出，供自定义 R3F 场景结合 `useScene().project(worldPos)` 直接复用。

```tsx | pure
import { Tooltip3D } from '@aura-react-comp/charts-3d';

<Tooltip3D
  visible={Boolean(hovered)}
  x={screenPoint.x}
  y={screenPoint.y}
  bounds={{ width: 640, height: 400 }}
  title="华东节点 · 上海"
  items={[
    { label: '吞吐量', value: '12,480 req/s', color: '#38bdf8' },
    { label: '延迟 P99', value: '18.4 ms', color: '#fbbf24' },
  ]}
/>;
```

### Tooltip3DProps

| 属性      | 说明                                                | 类型                                   | 默认值 |
| --------- | --------------------------------------------------- | -------------------------------------- | ------ |
| visible   | 是否显示提示框                                      | `boolean`                              | -      |
| x         | 锚点相对定位容器的水平像素坐标                      | `number`                               | -      |
| y         | 锚点相对定位容器的垂直像素坐标                      | `number`                               | -      |
| title     | 顶部标题                                            | `React.ReactNode`                      | -      |
| items     | 结构化多行指标项（`label` / `value` / `color?`）    | `Tooltip3DItem[]`                      | -      |
| content   | 自定义主体内容；传入后替代 `items` 渲染             | `React.ReactNode`                      | -      |
| bounds    | 画布或视口边界尺寸，用于在边缘空间不足时自动翻转    | `{ width: number; height: number }`    | -      |
| offset    | 提示框与锚点的偏移量（像素），支持单数值或 `{x, y}` | `number \| { x?: number; y?: number }` | `12`   |
| className | 自定义附加类名                                      | `string`                               | -      |
| style     | 自定义内联样式                                      | `React.CSSProperties`                  | -      |

### 相关纯函数

| 函数 / 常量                | 用途                                                          |
| -------------------------- | ------------------------------------------------------------- |
| `getScenePresetConfig`     | 读取场景预设（`default` / `inspection` / `top` / `front`）    |
| `DEFAULT_CAMERA_PRESETS`   | 默认内置的 4 组经典相机预设列表                               |
| `resolveCameraPreset`      | 按 `key` 解析并校验相机预设配置，未知项或异常坐标自动安全回退 |
| `resolveScenePerformance`  | 按性能档位与硬件核数/内存计算 `dpr`、`antialias` 与像素比上限 |
| `computeTooltip3DPosition` | 计算 2D 提示框定位坐标与边缘防溢出翻转方向（SSR 安全纯函数）  |

## 硬件性能自适应与离屏暂停

多 3D 图表同屏或长页面滚动场景下，持续满帧渲染会带来显著 GPU 与电量消耗。`Scene3D` 默认开启两项底层优化：

1. **硬件性能自适应分级（`performance`）**：默认 `'auto'` 通过 `resolveScenePerformance` 读取设备逻辑核数与内存——在低配设备（`hardwareConcurrency <= 4` 或 `deviceMemory <= 4`）自动温和降级至 `dpr: [1, 1.5]`；高配设备保持 `[1, 2]`；显式传 `'low'` 则降为 `[1, 1]` 并关闭 MSAA 抗锯齿。
2. **离屏自动暂停（`pauseWhenHidden`）**：默认 `true`，同时监听 `IntersectionObserver` 与 `document.visibilityState`。当容器滚出视口或浏览器标签页切至后台时，将底层 R3F `Canvas` 的 `frameloop` 动态切为 `'never'` 暂停渲染循环，回到视口立刻恢复 `'always'`。

## WebGL 降级

WebGL 上下文创建失败是运行时常态而非异常态：浏览器对同时存在的上下文有数量上限（超出后新的创建会抛错）、驱动禁用、headless 环境无软渲染兜底等都会命中。

Scene3D 内置错误边界：场景创建失败时**降级为占位说明**，异常不会冒泡——嵌入页面的 3D 卡崩了不能拖垮整块大屏。
