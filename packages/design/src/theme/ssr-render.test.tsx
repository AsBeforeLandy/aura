// @vitest-environment node
import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import {
  ThemeProvider,
  useTheme,
  LocaleProvider,
  useLocale,
  ConfigProvider,
  useConfig,
  enUS,
  Button,
  Input,
  InputNumber,
  Textarea,
  Select,
  Segmented,
  Switch,
  Slider,
  Tag,
  Alert,
  Empty,
  Spin,
  Modal,
  Drawer,
  Popover,
  Skeleton,
  Progress,
  Table,
  DatePicker,
  RangePicker,
  Row,
  Col,
  Descriptions,
  TimePicker,
  Tree,
  TreeSelect,
  Cascader,
  Statistic,
  Timeline,
  Image,
  List,
  AutoComplete,
  Transfer,
  Anchor,
  Affix,
  ColorPicker,
  Watermark,
  FloatButton,
  Tour,
  QRCode,
} from '../index';

/**
 * SSR 渲染回归：在无 DOM 的真实 Node 环境用 renderToString 渲染。
 * 渲染期（render body / render phase）任何 document / window 访问都会直接抛错，
 * 以此锁住「渲染期 SSR 安全」；effect 内的浏览器 API（如 ThemeProvider 写
 * document.documentElement.dataset）在服务端不执行，属预期行为。
 */

function ThemeProbe() {
  const theme = useTheme();
  return <div data-testid="theme-probe">{theme.mode}</div>;
}

function LocaleProbe() {
  const locale = useLocale();
  return <div data-testid="locale-probe">{locale.modal.okText}</div>;
}

function ConfigProbe() {
  const config = useConfig();
  return (
    <div data-testid="config-probe">
      {`${config.theme}-${config.palette}-${config.locale.locale}-${config.size}`}
    </div>
  );
}

describe('design 包 SSR 渲染', () => {
  it('ThemeProvider + useTheme 消费者可服务端渲染，且不写根元素属性', () => {
    const html = renderToString(
      <ThemeProvider theme="dark">
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(html).not.toBe('');
    expect(html).toContain('theme-probe');
    // 主题属性写入在 effect 中，服务端输出（水合前）不应包含
    expect(html).not.toContain('data-mode="');
    expect(html).not.toContain('data-theme="');
  });

  it('组件电池可服务端渲染不抛错', () => {
    const html = renderToString(
      <ThemeProvider theme="light">
        <Button>按钮</Button>
        <Input placeholder="输入" />
        <Textarea autoSize placeholder="多行" />
        <Select options={[{ label: '选项一', value: 'a' }]} value="a" />
        <Switch />
        <Slider />
        <Tag>标签</Tag>
        <Alert title="提示">描述</Alert>
        <Empty />
        <Spin />
        <Modal open title="SSR Portal 弹窗">
          默认 Portal 服务端安全跳过
        </Modal>
        <Modal open title="SSR 原地弹窗" getContainer={false}>
          原地渲染弹窗
        </Modal>
        <Drawer open title="SSR Portal 抽屉">
          默认 Portal 服务端安全跳过
        </Drawer>
        <Drawer open title="SSR 原地抽屉" getContainer={false}>
          原地渲染抽屉
        </Drawer>
        <Popover defaultOpen title="SSR Portal 气泡" content="Portal 跳过">
          <Button>触发</Button>
        </Popover>
        <Popover
          defaultOpen
          title="SSR 原地气泡"
          content="气泡内容"
          getPopupContainer={false}
        >
          <Button>原地触发</Button>
        </Popover>
        <Skeleton avatar round />
        <Skeleton.Button />
        <Skeleton.Image />
        <Progress percent={60} />
        <Progress type="circle" percent={80} />
        <Progress type="dashboard" percent={45} />
        <Segmented aria-label="SSR 分段" options={['日', '周', '月']} />
        <InputNumber aria-label="SSR 数字" defaultValue={12} min={0} max={99} />
        <Table
          caption="SSR 表格"
          columns={[
            { key: 'name', title: '姓名', dataIndex: 'name', sorter: true },
            { key: 'age', title: '年龄', dataIndex: 'age' },
          ]}
          dataSource={[{ key: '1', name: '林深', age: 29 }]}
          rowSelection={{ defaultSelectedRowKeys: ['1'] }}
          pagination={{ pageSize: 10 }}
        />
        <DatePicker
          aria-label="SSR 日期"
          defaultValue="2026-05-10"
          open
          getPopupContainer={false}
        />
        <RangePicker
          defaultValue={[new Date(2026, 4, 1), new Date(2026, 4, 10)]}
        />
        <Row gutter={16}>
          <Col span={12}>SSR 栅格</Col>
        </Row>
        <Descriptions
          title="SSR 描述"
          items={[{ key: '1', label: '版本', children: '0.6.0' }]}
        />
        <TimePicker aria-label="SSR 时间" defaultValue="09:30:00" />
        <Tree
          defaultExpandAll
          treeData={[
            {
              key: 'r',
              title: 'SSR 树节点',
              children: [{ key: 'c', title: '子节点' }],
            },
          ]}
        />
        <TreeSelect
          aria-label="SSR 树选择"
          treeData={[{ key: 'r', title: '总部' }]}
        />
        <Cascader
          aria-label="SSR 级联"
          options={[{ value: 'zj', label: '浙江' }]}
        />
        <Statistic title="SSR 指标" value={98765} />
        <Timeline items={[{ key: '1', children: 'SSR 节点' }]} />
        <Image src="https://example.com/a.png" alt="SSR 图片" />
        <List
          dataSource={['SSR 列表项']}
          renderItem={(item) => <List.Item>{item}</List.Item>}
        />
        <AutoComplete
          aria-label="SSR 自动补全"
          options={[{ value: 'alpha' }]}
        />
        <Transfer
          dataSource={[{ key: '1', title: 'SSR 穿梭项' }]}
          defaultTargetKeys={[]}
        />
        <Anchor items={[{ key: 'a', href: '#a', title: 'SSR 锚点' }]} />
        <Affix offsetTop={10}>
          <span>SSR 固钉</span>
        </Affix>
        <ColorPicker defaultValue="#7c3aed" showText />
        <Watermark content="SSR 水印">
          <span>SSR 受保护区域</span>
        </Watermark>
        <FloatButton aria-label="SSR 悬浮按钮" />
        <Tour
          open
          steps={[{ title: 'SSR 引导', description: '服务端安全渲染' }]}
        />
        <QRCode value="https://aura.example.com" />
      </ThemeProvider>,
    );

    expect(html).not.toBe('');
    expect(html).toContain('原地渲染弹窗');
    expect(html).toContain('原地渲染抽屉');
    expect(html).toContain('气泡内容');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('role="spinbutton"');
    expect(html).toContain('SSR 表格');
    expect(html).toContain('2026-05-10');
    expect(html).toContain('SSR 栅格');
    expect(html).toContain('SSR 描述');
    expect(html).toContain('09:30:00');
    expect(html).toContain('SSR 树节点');
    expect(html).toContain('SSR 指标');
    expect(html).toContain('SSR 节点');
    expect(html).toContain('SSR 列表项');
    expect(html).toContain('SSR 穿梭项');
    expect(html).toContain('SSR 锚点');
    expect(html).toContain('SSR 固钉');
    expect(html).toContain('#7c3aed');
    expect(html).toContain('SSR 受保护区域');
    expect(html).toContain('SSR 悬浮按钮');
    expect(html).toContain('role="dialog"');
  });

  it('ConfigProvider + useConfig + Segmented + InputNumber 可服务端渲染', () => {
    const html = renderToString(
      <ConfigProvider theme="dark" palette="ocean" locale={enUS} size="lg">
        <ConfigProbe />
        <Segmented aria-label="SSR Segmented" options={['Day', 'Week']} />
        <InputNumber aria-label="SSR InputNumber" defaultValue={5} />
        <Table
          columns={[
            { key: 'name', title: 'Name', dataIndex: 'name', sorter: true },
          ]}
          dataSource={[]}
        />
        <DatePicker
          aria-label="SSR DatePicker"
          open
          getPopupContainer={false}
        />
        <Empty />
      </ConfigProvider>,
    );

    expect(html).toContain('dark-ocean-en-US-lg');
    expect(html).toContain('aura-segmented-lg');
    expect(html).toContain('aura-input-number-lg');
    expect(html).toContain('aura-table-lg');
    expect(html).toContain('aura-date-picker-lg');
    expect(html).toContain('Select date');
    expect(html).toContain('Today');
    expect(html).toContain('Increase value');
    expect(html).toContain('No Data');
  });

  it('LocaleProvider + useLocale 可在服务端正常切换与局部覆写', () => {
    const html = renderToString(
      <LocaleProvider locale={enUS}>
        <LocaleProbe />
      </LocaleProvider>,
    );
    expect(html).toContain('OK');

    const partialHtml = renderToString(
      <LocaleProvider locale={{ modal: { okText: '确认提交' } }}>
        <LocaleProbe />
      </LocaleProvider>,
    );
    expect(partialHtml).toContain('确认提交');
  });
});
