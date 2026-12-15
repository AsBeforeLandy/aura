import React from 'react';
import { KpiCard } from '@aura-react-comp/charts';

const TREND_DATA = [32, 41, 38, 52, 49, 64, 72, 68, 85];

export default function KpiCardSparklineVariantsDemo() {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 16,
      }}
    >
      <KpiCard
        title="面积趋势 (area)"
        value={8520}
        delta="+18.2%"
        sparkline={TREND_DATA}
        sparklineType="area"
      />
      <KpiCard
        title="折线趋势 (line)"
        value={3140}
        delta="+6.4%"
        status="success"
        sparkline={TREND_DATA}
        sparklineType="line"
      />
      <KpiCard
        title="柱状趋势 (bar)"
        value={96}
        unit="ms"
        delta="-12.5%"
        status="danger"
        sparkline={[140, 128, 132, 118, 110, 105, 96]}
        sparklineType="bar"
      />
      <KpiCard title="加载骨架态" value={0} loading />
    </div>
  );
}
