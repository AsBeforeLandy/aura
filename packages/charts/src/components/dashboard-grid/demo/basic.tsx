import React from 'react';
import {
  BarChart,
  DashboardGrid,
  DashboardPanel,
  KpiCard,
  LineChart,
} from '@aura-react-comp/charts';

const TREND_DATA = [
  { month: '1月', orders: 1240, revenue: 328 },
  { month: '2月', orders: 1480, revenue: 396 },
  { month: '3月', orders: 1390, revenue: 372 },
  { month: '4月', orders: 1760, revenue: 468 },
  { month: '5月', orders: 1920, revenue: 512 },
  { month: '6月', orders: 2180, revenue: 590 },
];

export default function DashboardGridBasicDemo() {
  return (
    <DashboardGrid columns={12} gap={16}>
      <DashboardPanel colSpan={4}>
        <KpiCard
          title="月度订单量"
          value={2180}
          delta="+13.5%"
          deltaLabel="环比上月"
          sparkline={[1240, 1480, 1390, 1760, 1920, 2180]}
        />
      </DashboardPanel>
      <DashboardPanel colSpan={4}>
        <KpiCard
          title="月度营收"
          value={590}
          prefix="¥"
          unit="万"
          delta="+15.2%"
          status="success"
          sparkline={[328, 396, 372, 468, 512, 590]}
        />
      </DashboardPanel>
      <DashboardPanel colSpan={4}>
        <KpiCard
          title="季度目标达成"
          value="86.4"
          suffix="%"
          progress={86}
          delta="+4.1%"
          deltaLabel="周增量"
        />
      </DashboardPanel>

      <DashboardPanel
        title="订单增长走势"
        subtitle="近 6 个月核心单量"
        colSpan={7}
        exportFilename="orders-trend"
      >
        <LineChart
          data={TREND_DATA}
          xKey="month"
          height={240}
          series={[
            { key: 'orders', name: '订单量', area: true, curve: 'smooth' },
          ]}
        />
      </DashboardPanel>

      <DashboardPanel
        title="月度营收对比"
        subtitle="单位：万元"
        colSpan={5}
        exportFilename="revenue-bar"
      >
        <BarChart
          data={TREND_DATA}
          xKey="month"
          height={240}
          series={[{ key: 'revenue', name: '营收（万）' }]}
        />
      </DashboardPanel>
    </DashboardGrid>
  );
}
