import React, { useState } from 'react';
import { KpiCard } from '@aura-react-comp/charts';

export default function KpiCardBasicDemo() {
  const [selected, setSelected] = useState('gmv');

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 16,
      }}
    >
      <KpiCard
        title="实时成交额 (GMV)"
        value={1285400}
        prefix="¥"
        delta="+14.6%"
        deltaLabel="较昨日"
        sparkline={[78, 86, 82, 95, 108, 118, 132]}
        progress={84}
        active={selected === 'gmv'}
        onClick={() => setSelected('gmv')}
      />
      <KpiCard
        title="活跃用户数"
        value={48920}
        unit="人"
        delta={-3.2}
        deltaLabel="较上周"
        status="warning"
        sparkline={[52, 50, 54, 49, 47, 48, 45]}
        active={selected === 'dau'}
        onClick={() => setSelected('dau')}
      />
      <KpiCard
        title="服务可用率"
        value="99.98"
        suffix="%"
        delta="0.00%"
        deltaLabel="7日均值"
        status="success"
        progress={99}
        active={selected === 'sla'}
        onClick={() => setSelected('sla')}
      />
    </div>
  );
}
