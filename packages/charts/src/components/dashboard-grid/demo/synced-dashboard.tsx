import React from 'react';
import {
  BarChart,
  ChartSyncProvider,
  DashboardGrid,
  DashboardPanel,
  KpiCard,
  LineChart,
  darkTheme,
} from '@aura-react-comp/charts';

const DATA = [
  { day: '周一', qps: 4200, latency: 38 },
  { day: '周二', qps: 4950, latency: 41 },
  { day: '周三', qps: 5620, latency: 46 },
  { day: '周四', qps: 5310, latency: 42 },
  { day: '周五', qps: 6480, latency: 53 },
  { day: '周六', qps: 5890, latency: 45 },
  { day: '周日', qps: 4760, latency: 36 },
];

export default function SyncedDashboardDemo() {
  return (
    <ChartSyncProvider>
      <DashboardGrid columns={12} gap={14} theme="dark">
        <DashboardPanel colSpan={4}>
          <KpiCard
            title="峰值吞吐 (QPS)"
            value={6480}
            delta="+18.4%"
            deltaLabel="较上周"
            sparkline={DATA.map((d) => d.qps)}
            sparklineType="area"
          />
        </DashboardPanel>
        <DashboardPanel colSpan={4}>
          <KpiCard
            title="P95 响应耗时"
            value={42}
            unit="ms"
            delta="-6.2%"
            status="success"
            sparkline={DATA.map((d) => d.latency)}
            sparklineType="line"
          />
        </DashboardPanel>
        <DashboardPanel colSpan={4}>
          <KpiCard
            title="集群水位"
            value="68"
            suffix="%"
            progress={68}
            status="warning"
            delta="+2.4%"
            deltaLabel="较昨日"
          />
        </DashboardPanel>

        <DashboardPanel
          title="吞吐量趋势（跨图联动）"
          subtitle="悬停任意日期，右侧耗时柱图同步对齐"
          colSpan={6}
          exportFilename="sync-qps"
        >
          <LineChart
            data={DATA}
            xKey="day"
            height={240}
            theme={darkTheme}
            syncGroup="ops-screen"
            series={[{ key: 'qps', name: 'QPS', curve: 'smooth', area: true }]}
          />
        </DashboardPanel>

        <DashboardPanel
          title="P95 耗时分布（跨图联动）"
          subtitle="单位：ms"
          colSpan={6}
          exportFilename="sync-latency"
        >
          <BarChart
            data={DATA}
            xKey="day"
            height={240}
            theme={darkTheme}
            syncGroup="ops-screen"
            series={[{ key: 'latency', name: 'P95 耗时' }]}
          />
        </DashboardPanel>
      </DashboardGrid>
    </ChartSyncProvider>
  );
}
