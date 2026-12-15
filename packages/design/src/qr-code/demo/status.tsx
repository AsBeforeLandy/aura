import React, { useState } from 'react';
import { QRCode, Space, type QRCodeStatus } from '@aura-react-comp/design';

/** 不同业务状态展示（加载中、已过期可刷新、已扫描）。 */
export default () => {
  const [status, setStatus] = useState<QRCodeStatus>('expired');

  const handleRefresh = () => {
    setStatus('loading');
    setTimeout(() => setStatus('active'), 800);
  };

  return (
    <Space wrap align="center" size={16}>
      <QRCode value="https://aura.design/loading" status="loading" />
      <QRCode
        value="https://aura.design/expired"
        status={status}
        onRefresh={handleRefresh}
      />
      <QRCode value="https://aura.design/scanned" status="scanned" />
    </Space>
  );
};
