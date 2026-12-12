import React from 'react';
import {
  AutoComplete,
  Space,
  type AutoCompleteOptionItem,
} from '@aura-react-comp/design';

const GROUPED_OPTIONS: AutoCompleteOptionItem[] = [
  {
    label: '热门组件',
    options: [
      { value: 'AutoComplete', label: 'AutoComplete 自动完成' },
      { value: 'Select', label: 'Select 选择器' },
      { value: 'Transfer', label: 'Transfer 穿梭框（已归档）', disabled: true },
    ],
  },
  {
    label: '导航组件',
    options: [
      { value: 'Anchor', label: 'Anchor 锚点' },
      { value: 'Affix', label: 'Affix 固钉' },
    ],
  },
];

/** 分组建议、自定义筛选、一键清除与校验状态 */
export default () => (
  <Space direction="vertical" style={{ width: '100%', maxWidth: 360 }}>
    <AutoComplete
      options={GROUPED_OPTIONS}
      allowClear
      placeholder="输入组件英文或中文名过滤"
      filterOption={(input, option) =>
        option.value.toLowerCase().includes(input.trim().toLowerCase()) ||
        String(option.label ?? '')
          .toLowerCase()
          .includes(input.trim().toLowerCase())
      }
    />
    <Space wrap style={{ width: '100%' }}>
      <AutoComplete
        options={GROUPED_OPTIONS}
        status="warning"
        placeholder="警告校验状态"
        style={{ width: 170 }}
      />
      <AutoComplete
        options={GROUPED_OPTIONS}
        status="error"
        placeholder="错误校验状态"
        style={{ width: 170 }}
      />
    </Space>
  </Space>
);
