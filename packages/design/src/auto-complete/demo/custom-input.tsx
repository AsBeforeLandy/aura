import React, { useState } from 'react';
import {
  AutoComplete,
  Textarea,
  type AutoCompleteOption,
} from '@aura-react-comp/design';

const PROMPT_TEMPLATES: AutoCompleteOption[] = [
  { value: '请帮我总结本段技术方案的核心风险与收益' },
  { value: '请基于上述接口定义生成 TypeScript 类型与单元测试' },
  { value: '请检查这段 SQL 的索引命中情况并给出优化建议' },
];

/** 自定义多行输入框与方向键回填 */
export default () => {
  const [value, setValue] = useState('');

  return (
    <div style={{ maxWidth: 420 }}>
      <AutoComplete
        value={value}
        options={PROMPT_TEMPLATES}
        backfill
        onChange={setValue}
      >
        <Textarea
          rows={3}
          placeholder="输入关键词，使用 ↑ / ↓ 键预览并自动回填指令模板"
        />
      </AutoComplete>
    </div>
  );
};
