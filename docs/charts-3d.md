---
toc: content
---

# 概览

`@aura-react-comp/charts-3d` 是 charts 的 3D 延伸：真三维渲染（three.js + WebGL），但 API 风格、主题体系与提示框交互和 2D 图表完全一致。

## 安装

```bash
pnpm add @aura-react-comp/charts-3d three
```

`three` 是 peerDependency——不使用 3D 库时不会为其它包增加任何体积；使用 3D 时显式安装自己需要的版本。

## 30 秒看到效果

<code src="./demo/chart-3d.tsx" description="Bar3D 三维柱状矩阵：拖动旋转视角，滚轮缩放，悬停查看数值，柱体错峰生长入场。各组件的完整示例见上方索引对应的页面。">拖转我</code>

## 组件索引

| 组件                                   | 用途            | 关键能力                                         |
| -------------------------------------- | --------------- | ------------------------------------------------ |
| [Scene3D](/charts-3d-scene)            | 3D 画布容器     | 自适应、视角预设、性能分级与离屏暂停、WebGL 降级 |
| [Bar3D](/charts-3d-bar3d)              | 三维柱状矩阵    | 错峰生长动画、InstancedMesh、色带映射            |
| [Pie3D](/charts-3d-pie3d)              | 三维立体饼/环图 | 倒角挤压切片、高度阶梯、悬停径向弹出             |
| [Ribbon3D](/charts-3d-ribbon3d)        | 三维趋势丝带墙  | 多系列错落排布、样条平滑、单系列聚焦             |
| [Funnel3D](/charts-3d-funnel3d)        | 三维漏斗/金字塔 | 圆台/棱台悬浮分层、环节与总转化率提示            |
| [Radar3D](/charts-3d-radar3d)          | 三维分层雷达图  | 空间蛛网、多系列垂直透视、模型能力对比           |
| [Scatter3D](/charts-3d-scatter3d)      | 三维散点        | 三维位置编码、类别 / 按值着色                    |
| [Surface3D](/charts-3d-surface3d)      | 三维曲面        | 顶点色渐变、多段色带、线框模式                   |
| [Voxel3D](/charts-3d-voxel)            | 三维体素热力图  | 三维分类交叉、InstancedMesh、拾取提示            |
| [Network3D](/charts-3d-network)        | 三维关系网络    | 确定性布局、邻居高亮、分类图例                   |
| [Globe3D](/charts-3d-globe)            | 三维地球业务图  | 真实卫星地球、经纬度点位、立体飞线               |
| [ParticleField](/charts-3d-particles)  | 粒子背景装饰    | 星野 / 连线网络、鼠标视差、确定性初始化          |
| [DandelionField](/charts-3d-dandelion) | 蒲公英风散背景  | 3D 冠毛小伞、物理风场湍流、阵风交互              |
| [AuroraWave3D](/charts-3d-aurora)      | 丝绸极光波浪场  | 令牌驱动 GLSL 极光、菲涅尔辉光、Hero 前景叠加    |

## 设计三原则

**1. 与 2D 图表同一套语言**

高度编码数值、颜色沿色带映射、tooltip 的样式与交互——和 2D 热力图、折线图完全一致。读者从 2D 迁移到 3D 不需要学第二遍。

**2. 设计令牌直通**

场景内的颜色从 `--aura-*` CSS 变量读取（`useScene().readToken`），切换 `data-theme` 后 3D 场景与 2D 图表跟随同一套令牌。这是把 3D 做进 Aura 而不是「另起一个 three demo」的原因。

**3. 纯函数层与渲染层分离**

WebGL 无法在 jsdom 里运行，所以 3D 库的测试重心在**纯函数层**：投影（世界坐标 → 屏幕坐标，用正交相机手算断言）、高度缩放、色带归一化、粒子推进与连线收集。渲染层靠真浏览器截图验收。

## 体积与依赖

`three` 是 peerDependency（压缩后约 160KB，由使用方安装），`@react-three/fiber` 与 `three-stdlib` 是运行时依赖。产物里只包含 Aura 的几何与场景编排代码（12 个组件全量约 65KB brotli，支持 ESM 按需引入）——不用 3D 的下游完全不受影响。

## React 18 / 19 兼容说明

`@aura-react-comp/charts-3d` 当前底层依赖 `@react-three/fiber@^8.17.10`。由于 R3F v8 的内部 `react-reconciler` 与 React 18 绑定，在 React 19 项目中直接安装会触发 reconciler 运行时崩溃。

- **当前支持**：`peerDependencies` 已精确收窄为 `react: "^18.0.0"` 与 `react-dom: "^18.0.0"`，请在 React 18 项目中使用；
- **React 19 路线**：React 19 原生支持将随后续升级至 `@react-three/fiber` v9 一并交付；
- **其余包不受影响**：Aura 其余 React 组件包（`design` / `business` / `x` / `motion` / `charts` / `editor` / `icons`）均声明 `>=18.0.0`，可在 React 18 与 React 19 项目中使用。

## `Globe3D` 外部项目贴图部署说明

`Globe3D` 未传贴图 URL 时会自动渲染**内置程序化自然地球**（零外部资源依赖，离线可用）。若希望在业务项目中展示文档演示同款的高清真实卫星地球，请按以下方式准备静态贴图资源（本包 npm 产物不含大体积纹理图片，避免拖慢安装与构建）：

1. **获取纹理文件**：从本仓库 `public/textures/earth/` 目录拷贝 4 张 NASA Visible Earth 公有领域等距圆柱投影贴图（不含国界与政区线）：
   - `earth_atmos_2048.jpg`（地表反照率贴图）
   - `earth_normal_2048.jpg`（地形法线贴图）
   - `earth_specular_2048.jpg`（海洋高光贴图）
   - `earth_clouds_1024.png`（透明大气云层贴图）
2. **部署到站点或 CDN**：
   - **同源静态目录**：放进业务项目的 `public/textures/earth/`（Vite / Next.js / Webpack 静态目录），构建后随站点同源分发；
   - **独立 CDN / 对象存储**：上传至自有 CDN 后，需为图片资源配置 `Access-Control-Allow-Origin` 响应头（Three.js `TextureLoader` 默认采用匿名 CORS 请求，跨域缺少 CORS 头会导致 WebGL 拒绝绑定纹理）。
3. **一行接入 `textureBaseUrl`**：将静态目录或 CDN 前缀传入 `textureBaseUrl` 即可自动拼接 4 张标准贴图（完整交付方案与单项覆写见 [Globe3D 文档](/charts-3d-globe#外部项目贴图交付方案)）：

```tsx | pure
import { Globe3D, Scene3D } from '@aura-react-comp/charts-3d';

<Scene3D height={500} showCameraControls>
  <Globe3D textureBaseUrl="/textures/earth" points={points} arcs={arcs} />
</Scene3D>;
```

## 后续规划

- 升级 `@react-three/fiber` 至 v9，提供完整的 React 19 兼容支持
- 面向万级点云的 Scatter3D InstancedMesh 与拾取优化
- 关系网络的大规模布局预计算与增量更新
- 在明确地图数据授权后提供可选边界图层
