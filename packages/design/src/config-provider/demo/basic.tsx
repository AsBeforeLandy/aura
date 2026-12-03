import React, { useState } from 'react';
import {
  Button,
  ConfigProvider,
  Empty,
  Input,
  Space,
  enUS,
  zhCN,
  type ComponentSize,
  type ThemeMode,
  type ThemePalette,
} from '@aura-react-comp/design';

/** 统一配置主题、色板、语言包与全局组件尺寸。 */
export default () => {
  const [lang, setLang] = useState<'zh' | 'en'>('zh');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [palette, setPalette] = useState<ThemePalette>('violet');
  const [size, setSize] = useState<ComponentSize>('md');

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Space wrap>
        <Button onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}>
          语言：{lang === 'zh' ? '中文' : 'English'}
        </Button>
        <Button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
          明暗：{theme}
        </Button>
        <Button
          onClick={() =>
            setPalette(
              palette === 'violet'
                ? 'ocean'
                : palette === 'ocean'
                  ? 'sunset'
                  : 'violet',
            )
          }
        >
          色板：{palette}
        </Button>
        <Button
          onClick={() =>
            setSize(size === 'sm' ? 'md' : size === 'md' ? 'lg' : 'sm')
          }
        >
          尺寸：{size}
        </Button>
      </Space>

      <ConfigProvider
        locale={lang === 'zh' ? zhCN : enUS}
        theme={theme}
        palette={palette}
        size={size}
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <Space wrap>
            <Button variant="primary">主按钮</Button>
            <Input allowClear defaultValue="Aura" style={{ width: 200 }} />
          </Space>
          <Empty />
        </Space>
      </ConfigProvider>
    </Space>
  );
};
