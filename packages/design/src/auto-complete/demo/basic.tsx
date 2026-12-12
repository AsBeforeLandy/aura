import React, { useState } from 'react';
import { AutoComplete, type AutoCompleteOption } from '@aura-react-comp/design';

const EMAIL_DOMAINS = ['gmail.com', 'outlook.com', '163.com', 'qq.com'];

/** 基础邮箱后缀补全 */
export default () => {
  const [options, setOptions] = useState<AutoCompleteOption[]>([]);

  const handleSearch = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || trimmed.includes('@')) {
      setOptions([]);
      return;
    }
    setOptions(
      EMAIL_DOMAINS.map((domain) => ({
        value: `${trimmed}@${domain}`,
        label: `${trimmed}@${domain}`,
      })),
    );
  };

  return (
    <div style={{ maxWidth: 320 }}>
      <AutoComplete
        options={options}
        filterOption={false}
        onSearch={handleSearch}
        placeholder="输入邮箱前缀，例如 aura"
      />
    </div>
  );
};
