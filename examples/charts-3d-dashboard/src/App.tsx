import React, { useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Flex,
  Space,
  Switch,
  Tag,
  ThemeProvider,
} from '@aura-react-comp/design';
import type { ThemeMode, ThemePalette } from '@aura-react-comp/design';
import {
  Bar3D,
  Globe3D,
  Radar3D,
  Scene3D,
  Tooltip3D,
} from '@aura-react-comp/charts-3d';
import type {
  Bar3DDataItem,
  CameraPresetOption,
  Globe3DArc,
  Globe3DPoint,
  Radar3DIndicator,
  Radar3DSeries,
} from '@aura-react-comp/charts-3d';
import { LineChart, Sparkline } from '@aura-react-comp/charts';

type StageView = 'globe' | 'bar' | 'radar';

interface KpiItem {
  id: string;
  label: string;
  value: string;
  delta: string;
  variant: 'primary' | 'success' | 'info' | 'warning';
  trend: number[];
}

const PALETTES: readonly { value: ThemePalette; label: string }[] = [
  { value: 'ocean', label: 'Ocean' },
  { value: 'violet', label: 'Violet' },
  { value: 'sunset', label: 'Sunset' },
];

const KPI_ITEMS: readonly KpiItem[] = [
  {
    id: 'qps',
    label: '全球实时吞吐 (QPS)',
    value: '1.84M',
    delta: '+14.6%',
    variant: 'primary',
    trend: [112, 125, 134, 148, 162, 159, 176, 184],
  },
  {
    id: 'latency',
    label: '跨洲骨干 P99 延迟',
    value: '38.2 ms',
    delta: '-6.4%',
    variant: 'success',
    trend: [48, 46, 44, 43, 41, 40, 39, 38],
  },
  {
    id: 'nodes',
    label: '活跃边缘节点',
    value: '248 / 252',
    delta: '98.4% 在线',
    variant: 'info',
    trend: [236, 238, 240, 244, 245, 247, 248, 248],
  },
  {
    id: 'gpu',
    label: 'AI 推理算力负载',
    value: '76.5%',
    delta: '健康区间',
    variant: 'warning',
    trend: [61, 64, 68, 70, 74, 72, 75, 77],
  },
];

const GLOBE_POINTS: Globe3DPoint[] = [
  {
    id: 'sha',
    name: '上海核心枢纽',
    latitude: 31.23,
    longitude: 121.47,
    value: 980,
  },
  {
    id: 'sin',
    name: '新加坡边缘群',
    latitude: 1.35,
    longitude: 103.82,
    value: 860,
  },
  {
    id: 'tok',
    name: '东京推理中心',
    latitude: 35.68,
    longitude: 139.65,
    value: 810,
  },
  {
    id: 'fra',
    name: '法兰克福节点',
    latitude: 50.11,
    longitude: 8.68,
    value: 920,
  },
  {
    id: 'iad',
    name: '美东主集群',
    latitude: 38.95,
    longitude: -77.45,
    value: 950,
  },
  {
    id: 'sjc',
    name: '硅谷研发中心',
    latitude: 37.33,
    longitude: -121.89,
    value: 890,
  },
  {
    id: 'syd',
    name: '悉尼南太节点',
    latitude: -33.86,
    longitude: 151.21,
    value: 640,
  },
];

const GLOBE_ARCS: Globe3DArc[] = [
  { from: 'sha', to: 'sin', value: 860 },
  { from: 'sha', to: 'tok', value: 810 },
  { from: 'sha', to: 'fra', value: 920 },
  { from: 'fra', to: 'iad', value: 950 },
  { from: 'iad', to: 'sjc', value: 890 },
  { from: 'sjc', to: 'tok', value: 780 },
  { from: 'sin', to: 'syd', value: 640 },
];

const BAR_DATA: Bar3DDataItem[] = [
  { x: '华东', z: '推理', value: 92 },
  { x: '华东', z: '训练', value: 84 },
  { x: '华东', z: '检索', value: 76 },
  { x: '美东', z: '推理', value: 88 },
  { x: '美东', z: '训练', value: 95 },
  { x: '美东', z: '检索', value: 71 },
  { x: '欧洲', z: '推理', value: 79 },
  { x: '欧洲', z: '训练', value: 68 },
  { x: '欧洲', z: '检索', value: 83 },
  { x: '亚太', z: '推理', value: 86 },
  { x: '亚太', z: '训练', value: 74 },
  { x: '亚太', z: '检索', value: 80 },
];

const RADAR_INDICATORS: Radar3DIndicator[] = [
  { name: '吞吐能力', max: 100 },
  { name: '低延迟', max: 100 },
  { name: '可用性', max: 100 },
  { name: '安全合规', max: 100 },
  { name: '弹性扩缩', max: 100 },
  { name: '能效比', max: 100 },
];

const RADAR_SERIES: Radar3DSeries[] = [
  { name: '上海主集群', values: [95, 92, 99, 94, 90, 88] },
  { name: '美东主集群', values: [92, 86, 98, 96, 94, 82] },
  { name: '法兰克福节点', values: [85, 89, 97, 99, 84, 91] },
];

const THROUGHPUT_DATA = [
  { time: '00:00', apac: 620, emea: 410, amer: 540 },
  { time: '04:00', apac: 690, emea: 455, amer: 510 },
  { time: '08:00', apac: 840, emea: 530, amer: 480 },
  { time: '12:00', apac: 960, emea: 720, amer: 615 },
  { time: '16:00', apac: 910, emea: 810, amer: 790 },
  { time: '20:00', apac: 870, emea: 690, amer: 930 },
  { time: '24:00', apac: 780, emea: 520, amer: 860 },
];

export default function App() {
  const [mode, setMode] = useState<ThemeMode>('dark');
  const [palette, setPalette] = useState<ThemePalette>('ocean');
  const [stageView, setStageView] = useState<StageView>('globe');
  const [autoRotate, setAutoRotate] = useState(true);
  const [selectedHub, setSelectedHub] = useState<Globe3DPoint>(GLOBE_POINTS[0]);
  const [activePreset, setActivePreset] = useState<string>('复位');

  const tooltipItems = useMemo(
    () => [
      {
        label: '地理坐标',
        value: `${selectedHub.latitude.toFixed(2)}°, ${selectedHub.longitude.toFixed(2)}°`,
      },
      {
        label: '峰值吞吐',
        value: `${selectedHub.value ?? 0}k req/s`,
      },
      {
        label: '当前视角',
        value: activePreset,
      },
    ],
    [selectedHub, activePreset],
  );

  const handlePresetChange = (preset: CameraPresetOption) => {
    setActivePreset(preset.label);
  };

  return (
    <ThemeProvider mode={mode} palette={palette}>
      <div className="dashboard-shell">
        <div className="dashboard-container">
          <Space direction="vertical" size="lg" style={{ width: '100%' }}>
            {/* 顶部指挥台栏 */}
            <Card variant="outlined">
              <Card.Body>
                <Flex justify="between" align="center" wrap="wrap" gap="md">
                  <Space size="md" align="center">
                    <Badge status="success" />
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 700 }}>
                        Aura 3D 全球运营指挥大屏
                      </div>
                      <div className="dashboard-muted">
                        @aura-react-comp/charts-3d × charts × design 消费侧样板
                      </div>
                    </div>
                  </Space>

                  <Space size="md" align="center" wrap>
                    <Space size="sm">
                      {PALETTES.map((item) => (
                        <Button
                          key={item.value}
                          size="sm"
                          variant={
                            palette === item.value ? 'primary' : 'default'
                          }
                          onClick={() => setPalette(item.value)}
                        >
                          {item.label}
                        </Button>
                      ))}
                    </Space>

                    <Space size="sm" align="center">
                      <span className="dashboard-muted">自动巡航</span>
                      <Switch
                        checked={autoRotate}
                        onChange={(checked) => setAutoRotate(checked)}
                      />
                    </Space>

                    <Button
                      size="sm"
                      variant="default"
                      onClick={() =>
                        setMode((prev) => (prev === 'dark' ? 'light' : 'dark'))
                      }
                    >
                      {mode === 'dark' ? '切浅色' : '切暗色'}
                    </Button>
                  </Space>
                </Flex>
              </Card.Body>
            </Card>

            {/* 顶排 4 格 KPI + Sparkline */}
            <div className="dashboard-kpi-grid">
              {KPI_ITEMS.map((item) => (
                <Card key={item.id} variant="outlined">
                  <Card.Body>
                    <Flex justify="between" align="start" gap="sm">
                      <div>
                        <div className="dashboard-muted">{item.label}</div>
                        <div
                          className="dashboard-metric-value"
                          style={{ marginTop: 6 }}
                        >
                          {item.value}
                        </div>
                      </div>
                      <Tag variant={item.variant} size="sm">
                        {item.delta}
                      </Tag>
                    </Flex>
                    <div style={{ marginTop: 12 }}>
                      <Sparkline
                        data={item.trend}
                        type="area"
                        width={220}
                        height={36}
                        smooth
                        showLast
                        ariaLabel={`${item.label}趋势`}
                      />
                    </div>
                  </Card.Body>
                </Card>
              ))}
            </div>

            {/* 主舞台：左 3D 交互场景 + 右 2D 趋势与枢纽详情 */}
            <div className="dashboard-main-grid">
              <Card variant="outlined">
                <Card.Header>
                  <Flex justify="between" align="center" wrap="wrap" gap="sm">
                    <Space size="sm" align="center">
                      <span style={{ fontWeight: 600 }}>三维态势主舞台</span>
                      <Tag variant="info" size="sm">
                        视角：{activePreset}
                      </Tag>
                    </Space>
                    <Space size="sm">
                      <Button
                        size="sm"
                        variant={stageView === 'globe' ? 'primary' : 'default'}
                        onClick={() => setStageView('globe')}
                      >
                        全球飞线
                      </Button>
                      <Button
                        size="sm"
                        variant={stageView === 'bar' ? 'primary' : 'default'}
                        onClick={() => setStageView('bar')}
                      >
                        3D 算力柱阵
                      </Button>
                      <Button
                        size="sm"
                        variant={stageView === 'radar' ? 'primary' : 'default'}
                        onClick={() => setStageView('radar')}
                      >
                        多云雷达
                      </Button>
                    </Space>
                  </Flex>
                </Card.Header>
                <Card.Body>
                  <div className="dashboard-stage">
                    <Scene3D
                      height={460}
                      autoRotate={autoRotate}
                      showCameraControls
                      onCameraPresetChange={handlePresetChange}
                    >
                      {stageView === 'globe' && (
                        <Globe3D
                          points={GLOBE_POINTS}
                          arcs={GLOBE_ARCS}
                          textures={false}
                          showClouds
                          showAtmosphere
                          showLabels
                          onPointClick={(point) => setSelectedHub(point)}
                        />
                      )}
                      {stageView === 'bar' && (
                        <Bar3D data={BAR_DATA} maxHeight={160} tooltip />
                      )}
                      {stageView === 'radar' && (
                        <Radar3D
                          indicators={RADAR_INDICATORS}
                          series={RADAR_SERIES}
                        />
                      )}
                    </Scene3D>

                    {stageView === 'globe' && (
                      <Tooltip3D
                        visible
                        x={20}
                        y={20}
                        title={`焦点枢纽 · ${selectedHub.name}`}
                        items={tooltipItems}
                        bounds={{ width: 640, height: 460 }}
                      />
                    )}
                  </div>
                </Card.Body>
              </Card>

              <Space direction="vertical" size="md" style={{ width: '100%' }}>
                <Card variant="outlined">
                  <Card.Header>
                    <Flex justify="between" align="center">
                      <span style={{ fontWeight: 600 }}>
                        跨洲边缘实时吞吐趋势（k req/s）
                      </span>
                      <Tag variant="primary" size="sm">
                        24h 实时
                      </Tag>
                    </Flex>
                  </Card.Header>
                  <Card.Body>
                    <LineChart
                      data={THROUGHPUT_DATA}
                      xKey="time"
                      series={[
                        { key: 'apac', name: '亚太 APAC' },
                        { key: 'amer', name: '北美 AMER' },
                        { key: 'emea', name: '欧洲 EMEA' },
                      ]}
                      height={240}
                      smooth
                      area
                    />
                  </Card.Body>
                </Card>

                <Card variant="outlined">
                  <Card.Header>
                    <span style={{ fontWeight: 600 }}>全球核心枢纽快切</span>
                  </Card.Header>
                  <Card.Body>
                    <Space size="sm" wrap>
                      {GLOBE_POINTS.map((hub) => (
                        <Button
                          key={hub.id}
                          size="sm"
                          variant={
                            selectedHub.id === hub.id ? 'primary' : 'default'
                          }
                          onClick={() => {
                            setSelectedHub(hub);
                            setStageView('globe');
                          }}
                        >
                          {hub.name}
                        </Button>
                      ))}
                    </Space>
                  </Card.Body>
                </Card>
              </Space>
            </div>
          </Space>
        </div>
      </div>
    </ThemeProvider>
  );
}
