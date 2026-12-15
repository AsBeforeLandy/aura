import React from 'react';
import { ColorPicker, Space } from '@aura-react-comp/design';

const PRESETS = [
  {
    label: 'Aura 品牌色',
    colors: ['#7c3aed', '#9333ea', '#2563eb', '#ea580c', '#10b981'],
  },
  {
    label: '语义辅助色',
    colors: ['#3b82f6', '#f59e0b', '#ef4444', '#6b7280', '#111827'],
  },
];

/** 推荐色板、色值文本与一键清空。 */
export default () => (
  <Space wrap align="center">
    <ColorPicker defaultValue="#7c3aed" showText allowClear presets={PRESETS} />
    <ColorPicker
      defaultValue="#2563eb"
      presets={PRESETS}
      showText={(color) => `已选 ${color || '无'}`}
    />
  </Space>
);
