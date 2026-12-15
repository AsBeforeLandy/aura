import React from 'react';
import { ColorPicker, Space } from '@aura-react-comp/design';

/** 基础用法与尺寸展示。 */
export default () => (
  <Space wrap align="center">
    <ColorPicker size="sm" defaultValue="#7c3aed" />
    <ColorPicker size="md" defaultValue="#2563eb" />
    <ColorPicker size="lg" defaultValue="#ea580c" />
    <ColorPicker trigger="hover" defaultValue="#10b981" />
    <ColorPicker disabled defaultValue="#6b7280" />
  </Space>
);
