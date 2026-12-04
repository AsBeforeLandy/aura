import React from 'react';
import { Row, Col, Space } from '@aura-react-comp/design';

const cellStyle: React.CSSProperties = {
  padding: '12px 0',
  textAlign: 'center',
  borderRadius: 'var(--aura-radius-sm)',
  background: 'var(--aura-primary-100)',
  color: 'var(--aura-primary-800)',
  fontWeight: 500,
};

const altCellStyle: React.CSSProperties = {
  ...cellStyle,
  background: 'var(--aura-primary-200)',
};

/** 基础 24 栏等分、行列间距与列偏移示例。 */
export default () => (
  <Space direction="vertical" style={{ width: '100%' }}>
    <Row gutter={[16, 16]}>
      <Col span={12}>
        <div style={cellStyle}>col-12</div>
      </Col>
      <Col span={12}>
        <div style={altCellStyle}>col-12</div>
      </Col>
      <Col span={8}>
        <div style={cellStyle}>col-8</div>
      </Col>
      <Col span={8}>
        <div style={altCellStyle}>col-8</div>
      </Col>
      <Col span={8}>
        <div style={cellStyle}>col-8</div>
      </Col>
    </Row>

    <Row gutter={16}>
      <Col span={6}>
        <div style={cellStyle}>col-6</div>
      </Col>
      <Col span={6} offset={6}>
        <div style={altCellStyle}>col-6 offset-6</div>
      </Col>
      <Col span={6}>
        <div style={cellStyle}>col-6</div>
      </Col>
    </Row>

    <Row gutter={16} align="middle">
      <Col flex="120px">
        <div style={cellStyle}>定宽 120px</div>
      </Col>
      <Col flex="auto">
        <div style={altCellStyle}>flex="auto" 自适应填充</div>
      </Col>
    </Row>
  </Space>
);
