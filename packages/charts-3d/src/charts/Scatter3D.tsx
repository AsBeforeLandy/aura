import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { useScene } from '../core/Scene3D';
import { useChart3DSync } from '../core/useChart3DSync';
import { mixColor } from '@aura-react-comp/charts';
import { normalizeRatio } from '../core/projection';
import { CategoryLegend, ColorBandLegend } from '../core/SceneLegend';

/**
 * Scatter3D：三维散点图。
 *
 * 三个数值维度的位置编码（x / y / z），点大小与颜色可作为第四、第五个
 * 编码通道——但编码通道越多读者越难还原数值，size 默认关闭，
 * 需要时显式打开并配合 tooltip。
 */

export interface Scatter3DPoint {
  x: number;
  y: number;
  z: number;
  /** 类别名：同名的点共用一种颜色 */
  category?: string;
}

export interface Scatter3DProps {
  data?: Scatter3DPoint[];
  /** 点基础半径（世界单位） */
  pointSize?: number;
  /** 是否按 y 值渐变着色（关闭时按 category 着色） */
  colorByValue?: boolean;
  /** 色带两端（colorByValue 时生效） */
  colorRange?: [string, string];
  /** 坐标轴范围 [min, max]，不传按数据自动计算 */
  ranges?: { x?: [number, number]; y?: [number, number]; z?: [number, number] };
  /** 三条轴的长度（世界单位） */
  axisLength?: number;
  /** 命中提示框 */
  tooltip?: boolean;
  /** 跨图表联动分组名（与同组 2D / 3D 图表共享高亮状态） */
  syncGroup?: string;
}

/**
 * 场景外（无 SceneContext，如纯 jsdom 测试）的兜底系列色板。
 * 正常渲染时以 Scene3D 下发的 seriesColors 为准 —— 与 2D 图表同一套色板。
 */
const DEFAULT_SERIES = [
  '#7c3aed',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#6366f1',
];

/**
 * 三维散点的场景构造：轴框架 + 点位。
 * 纯数据计算拆出来，让缩放逻辑可以在 jsdom 里单测。
 */
export function buildScatterModel(
  data: Scatter3DPoint[],
  axisLength: number,
  ranges: Scatter3DProps['ranges'] = {},
) {
  const extent = (
    values: number[],
    fixed?: [number, number],
  ): [number, number] => {
    if (fixed) return fixed;
    const numeric = values.filter((v) => Number.isFinite(v));
    if (!numeric.length) return [0, 1];
    return [Math.min(...numeric), Math.max(...numeric)];
  };

  const validData = data.filter(
    (p) => Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z),
  );

  const xs = validData.map((p) => p.x);
  const ys = validData.map((p) => p.y);
  const zs = validData.map((p) => p.z);

  const [minX, maxX] = extent(xs, ranges.x);
  const [minY, maxY] = extent(ys, ranges.y);
  const [minZ, maxZ] = extent(zs, ranges.z);

  // 值 → -axis/2..axis/2 的坐标（居中于原点）
  const center = (value: number, min: number, max: number) => {
    if (max === min) return 0;
    return ((value - min) / (max - min) - 0.5) * axisLength;
  };

  const toX = (v: number) => center(v, minX, maxX);
  const toZ = (v: number) => center(v, minZ, maxZ);
  // y 是高度：0 平面对应 minY，向上为正
  const toY = (v: number) => center(v, minY, maxY);

  const points = validData.map((point) => ({
    point,
    position: new THREE.Vector3(toX(point.x), toY(point.y), toZ(point.z)),
    valueRatio: normalizeRatio(point.y, minY, maxY),
  }));

  return {
    points,
    ranges: { x: [minX, maxX], y: [minY, maxY], z: [minZ, maxZ] },
  };
}

export function Scatter3D({
  data = [],
  pointSize = 5,
  colorByValue = true,
  colorRange,
  ranges,
  axisLength = 240,
  tooltip = true,
  syncGroup,
}: Scatter3DProps) {
  const scene = useScene();
  const sync = useChart3DSync(syncGroup);
  const [hover, setHover] = useState<{
    point: Scatter3DPoint;
    position: THREE.Vector3;
  } | null>(null);

  React.useEffect(() => {
    if (sync.activeIndex !== null) setHover(null);
  }, [sync.activeIndex, sync.activeLabel]);

  const categories = useMemo(() => {
    const list: string[] = [];
    data.forEach((item) => {
      const category = item.category ?? '__default__';
      if (!list.includes(category)) list.push(category);
    });
    return list;
  }, [data]);

  const model = useMemo(
    () => buildScatterModel(data, axisLength, ranges),
    [data, axisLength, ranges],
  );

  // 主锚关联色：全部从场景系列色板取（与 2D 图表同源、随主题联动）；
  // 显式传入的 colorRange 优先，分类循环板直接用系列色板前段。
  const range = useMemo<[string, string]>(() => {
    if (colorRange) return colorRange;
    const series = scene?.seriesColors ?? DEFAULT_SERIES;
    return [series[0], series[1]];
  }, [scene, colorRange]);

  const categoryColors = useMemo<string[]>(
    () => scene?.seriesColors ?? DEFAULT_SERIES,
    [scene],
  );

  // 图例：类别模式列色点；按值模式列色带（两端标注 Y 量程）
  React.useEffect(() => {
    if (!scene || data.length === 0) return undefined;
    if (colorByValue) {
      const [minY, maxY] = model.ranges.y;
      scene.setOverlay(
        <ColorBandLegend
          min={minY}
          max={maxY}
          colorRange={range}
          label="Y 值"
        />,
      );
    } else {
      scene.setOverlay(
        <CategoryLegend
          items={categories.map((category, index) => ({
            label: category,
            color: categoryColors[index % categoryColors.length],
          }))}
        />,
      );
    }
    return () => scene.setOverlay(null);
  }, [
    scene,
    data.length,
    colorByValue,
    categories,
    model,
    range,
    categoryColors,
  ]);

  // 卸载时清理可能残留的提示框
  React.useEffect(
    () => () => {
      scene?.showTooltip(null, new THREE.Vector3());
    },
    [scene],
  );

  const colorOf = (point: Scatter3DPoint, valueRatio: number): string => {
    if (colorByValue) return mixColor(range[0], range[1], valueRatio);
    const categoryIndex = categories.indexOf(point.category ?? '__default__');
    return categoryColors[categoryIndex % categoryColors.length];
  };

  // 坐标轴框架：三条轴线沿 X / Y / Z
  const half = axisLength / 2;
  const axes: { a: THREE.Vector3; b: THREE.Vector3; color: string }[] = [
    {
      a: new THREE.Vector3(-half, -half, -half),
      b: new THREE.Vector3(half, -half, -half),
      color: '#94a3b8',
    },
    {
      a: new THREE.Vector3(-half, -half, -half),
      b: new THREE.Vector3(-half, half, -half),
      color: '#64748b',
    },
    {
      a: new THREE.Vector3(-half, -half, -half),
      b: new THREE.Vector3(-half, -half, half),
      color: '#94a3b8',
    },
  ];

  const syncedIndex = useMemo(
    () => sync.matchIndex(model.points.map((item) => item.point.category)),
    [model.points, sync],
  );
  const activeHover =
    hover ??
    (syncedIndex >= 0 && model.points[syncedIndex]
      ? {
          point: model.points[syncedIndex].point,
          position: model.points[syncedIndex].position,
        }
      : null);

  return (
    <group>
      {axes.map((axis, index) => (
        <line key={`axis-${index}`}>
          <bufferGeometry
            attach="geometry"
            onUpdate={(self) => self.setFromPoints([axis.a, axis.b])}
          />
          <lineBasicMaterial
            attach="material"
            color={axis.color}
            transparent
            opacity={0.7}
          />
        </line>
      ))}

      {model.points.map((item, index) => {
        const color = colorOf(item.point, item.valueRatio);
        const isHover = activeHover?.point === item.point;
        return (
          <mesh
            key={`point-${index}`}
            position={item.position}
            scale={isHover ? 1.35 : 1}
            onPointerOver={(event) => {
              event.stopPropagation();
              setHover({ point: item.point, position: item.position.clone() });
              sync.emit(index, item.point.category ?? index);
              if (tooltip && scene) {
                scene.showTooltip(
                  {
                    label: item.point.category ?? '散点',
                    row: null,
                    series: [
                      {
                        key: 'x',
                        name: 'X',
                        color,
                        value: item.point.x,
                        formatted: String(item.point.x),
                      },
                      {
                        key: 'y',
                        name: 'Y',
                        color,
                        value: item.point.y,
                        formatted: String(item.point.y),
                      },
                      {
                        key: 'z',
                        name: 'Z',
                        color,
                        value: item.point.z,
                        formatted: String(item.point.z),
                      },
                    ],
                  },
                  item.position
                    .clone()
                    .add(new THREE.Vector3(0, pointSize * 1.6, 0)),
                );
              }
            }}
            onPointerOut={() => {
              setHover(null);
              sync.clear();
              if (tooltip && scene)
                scene.showTooltip(null, new THREE.Vector3());
            }}
          >
            <sphereGeometry args={[pointSize, 20, 20]} />
            <meshStandardMaterial
              color={color}
              roughness={0.35}
              metalness={0.1}
              transparent
              opacity={activeOpacity(
                activeHover !== null,
                isHover || isNeighborOf(activeHover, item.point, data),
              )}
            />
          </mesh>
        );
      })}
    </group>
  );
}

/** 有命中时，非命中非邻居的点压暗 */
function activeOpacity(hasHover: boolean, isHighlight: boolean): number {
  if (!hasHover || isHighlight) return 1;
  return 0.25;
}

/** 判断某点是否是命中点的同数据邻居（简化：位置相同即邻居） */
function isNeighborOf(
  hover: { point: Scatter3DPoint; position: THREE.Vector3 } | null,
  point: Scatter3DPoint,
  data: Scatter3DPoint[],
): boolean {
  if (!hover) return false;
  const hoverIndex = data.indexOf(hover.point);
  const pointIndex = data.indexOf(point);
  if (hoverIndex < 0 || pointIndex < 0) return false;
  return Math.abs(hoverIndex - pointIndex) === 1;
}
