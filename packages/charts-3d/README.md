# @aura-react-comp/charts-3d

[![npm](https://img.shields.io/npm/v/@aura-react-comp/charts-3d)](https://www.npmjs.com/package/@aura-react-comp/charts-3d)
[![Docs](https://img.shields.io/badge/docs-asbeforelandy.github.io/aura-7c3aed)](https://asbeforelandy.github.io/aura/charts-3d)

Aura 3D 可视化组件库：基于 Three.js 与 React Three Fiber 的 3D 数据图表、关系网络、地球飞线与氛围背景组件，原生适配 Aura 双轴主题（明暗模式 × 色板）与无障碍降级。

## 安装

本包将 `react`、`react-dom`、`three` 与 `@react-three/fiber` 声明为 `peerDependencies`，请按项目所用的 React 主版本安装对应版本的 `@react-three/fiber`：

```bash
# React 18 项目（安装 @react-three/fiber v8）
pnpm add @aura-react-comp/charts-3d three @react-three/fiber@^8.17.10 react react-dom

# React 19 项目（安装 @react-three/fiber v9）
pnpm add @aura-react-comp/charts-3d three @react-three/fiber@^9.0.0 react react-dom
```

如使用 TypeScript，建议同步安装 `@types/three`：

```bash
pnpm add -D @types/three
```

## 快速开始

使用 `Scene3D` 作为统一的 WebGL 舞台容器（内置灯光预设、相机预设、离屏降帧、WebGL 异常兜底与主题联动），在其中组合 3D 图表组件：

```tsx
import { Scene3D, Bar3D } from '@aura-react-comp/charts-3d';

const data = [
  { x: '华东', z: 'Q1', value: 128 },
  { x: '华北', z: 'Q1', value: 96 },
  { x: '华南', z: 'Q1', value: 112 },
  { x: '华东', z: 'Q2', value: 154 },
  { x: '华北', z: 'Q2', value: 118 },
  { x: '华南', z: 'Q2', value: 136 },
];

export function Demo() {
  return (
    <Scene3D height={420} preset="studio" cameraPreset="iso">
      <Bar3D data={data} />
    </Scene3D>
  );
}
```

### 全球业务地球飞线示例

```tsx
import { Scene3D, Globe3D } from '@aura-react-comp/charts-3d';

export function GlobalOpsMap() {
  return (
    <Scene3D height={480} preset="cyber">
      <Globe3D
        points={[
          { name: '上海', lat: 31.23, lng: 121.47, value: 95 },
          { name: '新加坡', lat: 1.35, lng: 103.82, value: 82 },
          { name: '法兰克福', lat: 50.11, lng: 8.68, value: 76 },
        ]}
        arcs={[
          { from: [31.23, 121.47], to: [1.35, 103.82] },
          { from: [31.23, 121.47], to: [50.11, 8.68] },
        ]}
      />
    </Scene3D>
  );
}
```

## 组件总览（14 项）

| 分组       | 组件                              | 说明                                                         |
| ---------- | --------------------------------- | ------------------------------------------------------------ |
| 舞台与交互 | `Scene3D`                         | 统一 3D 舞台容器，支持灯光预设、相机视角、离屏降帧与性能档位 |
| 舞台与交互 | `Tooltip3D`                       | 3D 场景悬停浮层与视口边界避让                                |
| 3D 图表    | `Bar3D`                           | 3D 柱状图（支持矩阵分布、高度动画与多色板）                  |
| 3D 图表    | `Pie3D`                           | 3D 饼图 / 环形图（支持扇区厚度与选中凸起）                   |
| 3D 图表    | `Ribbon3D`                        | 3D 丝带折线 / 面积趋势图                                     |
| 3D 图表    | `Funnel3D`                        | 3D 漏斗图（支持圆锥 / 棱台形态）                             |
| 3D 图表    | `Radar3D`                         | 3D 多维雷达图                                                |
| 3D 图表    | `Scatter3D`                       | 3D 散点 / 气泡图                                             |
| 3D 图表    | `Surface3D`                       | 3D 连续曲面图与色带渐变                                      |
| 3D 图表    | `Voxel3D`                         | 3D 体素 / 热力网格图                                         |
| 网络与地理 | `Network3D`                       | 3D 关系拓扑网络图                                            |
| 网络与地理 | `Globe3D`                         | 3D 地球、业务节点与动态飞线                                  |
| 氛围动效   | `ParticleField`                   | 3D 粒子连线星场                                              |
| 氛围动效   | `DandelionField` / `AuroraWave3D` | 蒲公英物理风场与 3D 极光波浪氛围背景                         |

完整 API 与在线交互示例见 [在线文档站](https://asbeforelandy.github.io/aura/charts-3d)。

## 许可证

MIT
