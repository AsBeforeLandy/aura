import React, { useState } from 'react';
import {
  BarChart,
  ChartSyncProvider,
  LineChart,
  useChartExport,
} from '@aura-react-comp/charts';

const data = [
  { month: '1月', orders: 1240, refunds: 180, revenue: 32.4 },
  { month: '2月', orders: 980, refunds: 120, revenue: 26.8 },
  { month: '3月', orders: 1560, refunds: 210, revenue: 41.2 },
  { month: '4月', orders: 1820, refunds: 195, revenue: 48.6 },
  { month: '5月', orders: 2140, refunds: 240, revenue: 56.9 },
  { month: '6月', orders: 1960, refunds: 165, revenue: 52.1 },
];

export default function InteractionDemo() {
  const [selectable, setSelectable] = useState(true);
  const [status, setStatus] = useState('');
  const { containerRef, download } = useChartExport<HTMLDivElement>();

  const handleExport = async (format: 'png' | 'svg') => {
    try {
      await download({
        format,
        filename: `aura-orders-trend.${format}`,
        pixelRatio: 2,
      });
      setStatus(`已触发 ${format.toUpperCase()} 导出`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '导出失败');
    }
  };

  const btnStyle: React.CSSProperties = {
    padding: '4px 10px',
    fontSize: 12,
    borderRadius: 6,
    border: '1px solid var(--aura-border)',
    background: 'var(--aura-bg-secondary)',
    color: 'var(--aura-text)',
    cursor: 'pointer',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <button
          type="button"
          style={btnStyle}
          onClick={() => setSelectable((v) => !v)}
        >
          图例筛选：{selectable ? '已开启' : '已锁定'}
        </button>
        <button
          type="button"
          style={btnStyle}
          onClick={() => handleExport('png')}
        >
          导出高清 PNG (2x)
        </button>
        <button
          type="button"
          style={btnStyle}
          onClick={() => handleExport('svg')}
        >
          导出独立 SVG
        </button>
        {status ? (
          <span style={{ fontSize: 12, color: 'var(--aura-text-secondary)' }}>
            {status}
          </span>
        ) : null}
      </div>

      <ChartSyncProvider>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 16,
          }}
        >
          <div ref={containerRef}>
            <LineChart
              data={data}
              xKey="month"
              height={260}
              syncGroup="sales-overview"
              legend={{ selectable }}
              series={[
                { key: 'orders', name: '订单量' },
                { key: 'refunds', name: '退款量', area: true },
              ]}
            />
          </div>
          <BarChart
            data={data}
            xKey="month"
            height={260}
            syncGroup="sales-overview"
            legend={{ selectable }}
            series={[{ key: 'revenue', name: '营收（万元）' }]}
          />
        </div>
      </ChartSyncProvider>
    </div>
  );
}
