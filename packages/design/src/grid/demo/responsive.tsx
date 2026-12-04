import React from 'react';
import { Row, Col } from '@aura-react-comp/design';

const cardStyle: React.CSSProperties = {
  padding: '16px 12px',
  textAlign: 'center',
  borderRadius: 'var(--aura-radius-md)',
  background: 'var(--aura-bg-secondary)',
  border: '1px solid var(--aura-border)',
  color: 'var(--aura-text)',
};

/** 拖动视口宽度可查看不同断点下的列数变化。 */
export default () => (
  <Row gutter={[{ xs: 8, sm: 12, md: 16, lg: 24 }, 16]}>
    {['模块 A', '模块 B', '模块 C', '模块 D'].map((label) => (
      <Col key={label} xs={24} sm={12} md={8} lg={6} xl={6} xxl={6}>
        <div style={cardStyle}>{label}</div>
      </Col>
    ))}
  </Row>
);
