---
toc: content
---

# Globe3D

三维地球业务可视化。用经纬度定位业务节点，用球面弧线表示跨区域连接，数值映射到点位大小和颜色，适合全球业务分布、物流干线、网络节点和区域指标大屏。

`Globe3D` 是 `Scene3D` 的场景子组件。

## 何时使用

- 需要展示全球或跨区域业务节点的地理位置与指标。
- 需要表达城市、机房、仓库之间的连接线路。
- 需要在不引入大型地图 SDK 的情况下展示轻量地球场景。

## 代码演示

<code src="./demo/chart-3d-globe.tsx" description="全球业务节点与线路：自动环绕、悬停查看指标、点击选择节点。">全球业务网络</code>

## API

### Globe3DProps

| 属性            | 说明                                                             | 类型                               | 默认值                   |
| --------------- | ---------------------------------------------------------------- | ---------------------------------- | ------------------------ |
| points          | 业务节点                                                         | `Globe3DPoint[]`                   | `[]`                     |
| arcs            | 跨节点弧线                                                       | `Globe3DArc[]`                     | `[]`                     |
| radius          | 地球半径（世界单位）                                             | `number`                           | `120`                    |
| pointSize       | 点位基础半径（世界单位）                                         | `number`                           | `4`                      |
| arcHeight       | 弧线最大抬升比例，相对于地球半径                                 | `number`                           | `0.35`                   |
| textureBaseUrl  | 贴图基础目录或 CDN 前缀，自动拼接 4 张标准卫星贴图               | `string`                           | -                        |
| textures        | 批量覆写或显式禁用外部贴图（传 `false` / `null` 强制程序化地球） | `Globe3DTextures \| false \| null` | -                        |
| textureUrl      | 真实地球地表贴图 URL（等距圆柱投影），优先级高于 textureBaseUrl  | `string`                           | 内置程序化自然地球       |
| normalMapUrl    | 地形法线贴图 URL（山脉立体光影起伏）                             | `string`                           | -                        |
| bumpMapUrl      | 地形灰度凹凸贴图 URL                                             | `string`                           | -                        |
| bumpScale       | 凹凸贴图高度系数                                                 | `number`                           | `2.4`                    |
| specularMapUrl  | 海洋高光贴图 URL（海洋反光、陆地哑光）                           | `string`                           | 内置海洋高光             |
| cloudsUrl       | 透明大气云层贴图 URL                                             | `string`                           | 内置漂移云层             |
| globeColor      | 球体染色基准色                                                   | `string`                           | `'#ffffff'`              |
| atmosphereColor | 大气层辉光颜色                                                   | `string`                           | 真实瑞利天空蓝           |
| colorRange      | 点位与弧线数值色带两端                                           | `[string, string]`                 | `['#38bdf8', '#fbbf24']` |
| showClouds      | 是否显示缓慢漂移的独立 3D 大气云层                               | `boolean`                          | `true`                   |
| showGrid        | 是否显示每 30° 的辅助经纬网与空间轨道环                          | `boolean`                          | `false`                  |
| showDots        | 是否显示球面斐波那契圆点阵叠层                                   | `boolean`                          | `false`                  |
| showAtmosphere  | 是否显示内外双层瑞利大气散射辉光                                 | `boolean`                          | `true`                   |
| animateArcs     | 是否开启飞线流光、云层漂移与节点脉冲动画                         | `boolean`                          | `true`                   |
| legend          | 是否显示数值色带图例                                             | `boolean`                          | `true`                   |
| tooltip         | 是否显示命中提示框                                               | `boolean`                          | `true`                   |
| showLabels      | 是否显示高可读胶囊城市标签；仅 30 个节点以内生效                 | `boolean`                          | `false`                  |
| onPointClick    | 节点点击回调                                                     | `(point: Globe3DPoint) => void`    | -                        |

### Globe3DPoint

```ts
interface Globe3DPoint {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  value?: number;
}
```

纬度范围 `[-90, 90]`，经度会归一化到 `[-180, 180)`。重复 `id` 保留首个节点，非有限坐标会被过滤。

### Globe3DArc

```ts
interface Globe3DArc {
  from: string;
  to: string;
  value?: number;
}
```

`from` 和 `to` 引用点位 `id`。不存在端点的弧线与自环会被忽略。

### 纯函数与常量

| 函数 / 常量            | 用途                                                           |
| ---------------------- | -------------------------------------------------------------- |
| `GLOBE_TEXTURE_FILES`  | 标准 4 张卫星地球贴图默认文件名常量                            |
| `resolveGlobeTextures` | 合并 `textures` 与 `textureBaseUrl`，输出安全可用的贴图 URL 集 |
| `isSafeTextureUrl`     | 校验贴图地址协议安全性（放行相对路径与 http/https/blob/data）  |
| `latLngToVector3`      | 经纬度转 Three.js 三维坐标                                     |
| `buildGlobeModel`      | 过滤业务数据并生成点位、弧线、经纬网与点阵                     |
| `buildSphereDots`      | 生成均匀的斐波那契球面点阵坐标                                 |
| `buildArcTubes`        | 将球面弧线合并为立体渐变管道网格数据                           |
| `sampleArcPosition`    | 按归一化进度在弧线路径上插值定位飞线粒子                       |

坐标约定为 `x = r·cos(lat)·cos(lng)`、`y = r·sin(lat)`、`z = -r·cos(lat)·sin(lng)`。

## 外部项目贴图交付方案

为避免数 MB 静态纹理图片拖慢 npm 包安装与构建体积，`@aura-react-comp/charts-3d` 产物不包含位图贴图文件。外部业务项目可按实际部署形态选择以下三种零门槛交付方案：

### 方案一：同源静态目录自托管（推荐）

将 4 张标准等距圆柱投影贴图（见 `GLOBE_TEXTURE_FILES`）拷贝到业务项目的静态目录（例如 Vite / Next.js / Webpack 的 `public/textures/earth/`）：

- `earth_atmos_2048.jpg`（地表反照率贴图）
- `earth_normal_2048.jpg`（地形法线贴图）
- `earth_specular_2048.jpg`（海洋高光贴图）
- `earth_clouds_1024.png`（透明大气云层贴图）

随后只需一行 `textureBaseUrl` 即可自动完成全部 4 张贴图路径拼接（自动兼容有无尾斜杠）：

```tsx | pure
import { Globe3D, Scene3D } from '@aura-react-comp/charts-3d';

<Scene3D height={500} showCameraControls>
  <Globe3D textureBaseUrl="/textures/earth" points={points} arcs={arcs} />
</Scene3D>;
```

### 方案二：独立 CDN / 对象存储分发与单项覆写

若静态资源托管在独立 CDN，直接将 CDN 前缀传入 `textureBaseUrl`，同时可通过 `textures` 精准替换或禁用单张贴图：

```tsx | pure
import { Globe3D, Scene3D } from '@aura-react-comp/charts-3d';

<Scene3D height={500}>
  <Globe3D
    textureBaseUrl="https://cdn.example.com/earth"
    textures={{
      // 仅替换夜间地表贴图，并关闭云层贴图请求；法线与海洋高光仍沿用 CDN 前缀
      map: 'https://cdn.example.com/earth/earth_night_2048.jpg',
      cloudsMap: false,
    }}
    points={points}
    arcs={arcs}
  />
</Scene3D>;
```

> **CDN 跨域提示**：Three.js `TextureLoader` 以 `crossOrigin="anonymous"` 发起图片请求，独立域名 CDN 必须返回 `Access-Control-Allow-Origin` 响应头，否则 WebGL 会拒绝绑定跨域纹理并触发降级。

### 方案三：无纹理程序化地球优雅降级

以下任意场景下，`Globe3D` 均会自动渲染零依赖的内置程序化自然地球（深海渐变、自然地貌轮廓、南北极冰盖、海洋高光与气旋云层），**绝不白屏或抛出未捕获异常**：

- 未传 `textureBaseUrl` 与任何贴图 URL（开箱即用，适合内网/离线环境）；
- 显式传入 `textures={false}`（即使配置了 `textureBaseUrl` 也会跳过外部贴图请求）；
- 外部贴图请求 404、断网或因 CDN 缺少 CORS 头导致加载失败。

## 设计说明

**真实地球模型 + 零依赖兜底**

支持传入等距圆柱投影（Equirectangular）的真实卫星地球地表、地形法线/凹凸、海洋高光与透明云层贴图，经纬度坐标与标准 Three.js 球面 UV 精确对齐。未传外部贴图或贴图加载期间，组件会自动渲染内置程序化自然地球（海洋、陆地地貌、极地冰盖与云层），保证离线与弱网环境下同样开箱即用。

**弧线沿球面插值**

连线使用球面线性插值并在中点按正弦曲线抬升，避免穿越地球内部；对跖点采用确定性切平面处理，不会产生零向量或 NaN。

**限制信息密度**

默认不显示标签；开启后以高可读胶囊样式展示，且只在 30 个节点以内生效。需要展示大量城市时，建议聚合为区域节点，或通过点击联动外部列表。

## 地图数据合规

本组件及其文档演示使用的自然地理卫星纹理（NASA Visible Earth Public Domain）**仅展示自然地貌、海洋与云层，不包含国界线或行政区划**。若业务需要边界、海域或政区图层，请通过 `textureUrl` 自行接入具有明确授权与审图资质的数据源，并遵守目标地区的地图与测绘合规要求。
