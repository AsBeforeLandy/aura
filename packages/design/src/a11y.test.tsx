import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import { axe } from 'jest-axe';
import {
  Affix,
  Alert,
  Anchor,
  AutoComplete,
  Avatar,
  Badge,
  Breadcrumb,
  Button,
  Card,
  Cascader,
  Checkbox,
  Col,
  Collapse,
  ColorPicker,
  ConfigProvider,
  DatePicker,
  Descriptions,
  Divider,
  Drawer,
  Dropdown,
  Empty,
  Flex,
  FloatButton,
  Form,
  Image,
  Input,
  InputNumber,
  Layout,
  List,
  Menu,
  Modal,
  Pagination,
  Popconfirm,
  Popover,
  Progress,
  QRCode,
  Radio,
  RangePicker,
  Rate,
  Result,
  Row,
  Scrollbar,
  Segmented,
  Select,
  Skeleton,
  Slider,
  Space,
  Spin,
  Statistic,
  Steps,
  Switch,
  Table,
  Tabs,
  Tag,
  Textarea,
  TimePicker,
  Timeline,
  Tooltip,
  Tour,
  Transfer,
  Tree,
  TreeSelect,
  Typography,
  Upload,
  Watermark,
  enUS,
} from '@aura-react-comp/design';

/**
 * 无障碍（a11y）测试
 *
 * 目的：确保组件向外暴露的语义结构（role / label / aria-* / 标题层级）
 * 符合 axe-core 的基本规则，避免出现「图标按钮无名称」「表单控件无标签」
 * 这类对读屏用户完全不可用的缺陷。
 *
 * 环境限制：jsdom 不做真实布局与样式计算，因此 axe 的 color-contrast
 * 规则在此不生效；本文件覆盖的是语义层面。
 */

/** 渲染并断言无 axe 违规 */
async function expectNoViolations(ui: React.ReactElement) {
  const { container } = render(ui);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
}

const selectOptions = [
  { label: '苹果', value: 'apple' },
  { label: '香蕉', value: 'banana' },
];

describe('a11y — 通用', () => {
  it('Button（含纯图标场景需可访问名称）', async () => {
    await expectNoViolations(
      <Space>
        <Button>提交</Button>
        <Button variant="primary">主要操作</Button>
        <Button aria-label="关闭">×</Button>
      </Space>,
    );
  });

  it('Divider', async () => {
    await expectNoViolations(<Divider>分组标题</Divider>);
  });

  it('Space 与 Flex 布局容器', async () => {
    await expectNoViolations(
      <Space direction="vertical">
        <Flex gap={8}>
          <span>左</span>
          <span>右</span>
        </Flex>
      </Space>,
    );
  });

  it('Tag', async () => {
    await expectNoViolations(
      <Space>
        <Tag>默认</Tag>
        <Tag variant="success">成功</Tag>
      </Space>,
    );
  });

  it('Avatar 与 Badge', async () => {
    await expectNoViolations(
      <Space>
        <Avatar>李</Avatar>
        <Badge count={5}>
          <span>邮件</span>
        </Badge>
      </Space>,
    );
  });

  it('Card', async () => {
    await expectNoViolations(
      <Card>
        <p>卡片内容</p>
      </Card>,
    );
  });

  it('Empty 与 Result', async () => {
    await expectNoViolations(<Empty />);
    await expectNoViolations(<Result variant="success" title="操作成功" />);
  });

  it('Spin', async () => {
    await expectNoViolations(<Spin />);
  });

  it('ConfigProvider（组合主题、语言包与组件）', async () => {
    await expectNoViolations(
      <ConfigProvider locale={enUS} theme="light" palette="ocean" size="md">
        <Space>
          <Button variant="primary">Confirm</Button>
          <Empty />
        </Space>
      </ConfigProvider>,
    );
  });

  it('Segmented（分段控制器）', async () => {
    await expectNoViolations(
      <Segmented
        aria-label="视图切换"
        options={[
          { label: '列表', value: 'list' },
          { label: '看板', value: 'board' },
          { label: '日历', value: 'calendar', disabled: true },
        ]}
      />,
    );
  });

  it('Table（数据表格，含排序、行选择与分页）', async () => {
    await expectNoViolations(
      <Table
        caption="成员表格"
        columns={[
          { key: 'name', title: '姓名', dataIndex: 'name', sorter: true },
          { key: 'role', title: '角色', dataIndex: 'role' },
        ]}
        dataSource={[
          { key: '1', name: '张三', role: '架构师' },
          { key: '2', name: '李四', role: '工程师' },
        ]}
        rowSelection={{ defaultSelectedRowKeys: ['1'] }}
        pagination={{ pageSize: 10 }}
      />,
    );
  });
});

describe('a11y — 表单控件（必须可被标注）', () => {
  it('Input（有 label 关联）', async () => {
    await expectNoViolations(
      <label>
        用户名
        <Input placeholder="请输入" />
      </label>,
    );
  });

  it('InputNumber（有 label 与 aria-label）', async () => {
    await expectNoViolations(
      <Space>
        <label>
          数量
          <InputNumber defaultValue={3} min={0} max={10} />
        </label>
        <InputNumber aria-label="金额" defaultValue={100} precision={2} />
      </Space>,
    );
  });

  it('DatePicker（收起态与展开态）', async () => {
    await expectNoViolations(
      <label>
        预约日期
        <DatePicker defaultValue="2026-05-10" />
      </label>,
    );
    await expectNoViolations(
      <DatePicker aria-label="截止日期" defaultValue="2026-05-10" open />,
    );
  });

  it('Textarea', async () => {
    await expectNoViolations(
      <label>
        备注
        <Textarea placeholder="请输入备注" />
      </label>,
    );
  });

  it('Checkbox 与 Switch', async () => {
    await expectNoViolations(
      <Space direction="vertical">
        <Checkbox>同意条款</Checkbox>
        <Switch aria-label="启用通知" />
      </Space>,
    );
  });

  it('Select', async () => {
    // role="combobox" 落在 div 上，无法被 <label> 关联，必须用 aria-label
    await expectNoViolations(
      <Select options={selectOptions} placeholder="请选择" aria-label="水果" />,
    );
  });

  it('Slider 与 Rate', async () => {
    await expectNoViolations(
      <Space direction="vertical">
        <Slider aria-label="音量" />
        <Rate aria-label="评分" />
      </Space>,
    );
  });

  it('Slider（range 模式，两个滑块名称可区分）', async () => {
    await expectNoViolations(
      <Slider range defaultValue={[20, 60]} aria-label="价格区间" />,
    );
  });
});

describe('a11y — 导航与反馈', () => {
  it('Menu', async () => {
    await expectNoViolations(
      <Menu selectedKey="home" onSelect={() => {}}>
        <Menu.Item itemKey="home">首页</Menu.Item>
        <Menu.Item itemKey="settings">设置</Menu.Item>
      </Menu>,
    );
  });

  it('Breadcrumb', async () => {
    await expectNoViolations(
      <Breadcrumb>
        <Breadcrumb.Item href="/">首页</Breadcrumb.Item>
        <Breadcrumb.Item>列表</Breadcrumb.Item>
      </Breadcrumb>,
    );
  });

  it('Pagination', async () => {
    await expectNoViolations(
      <Pagination current={1} total={500} onChange={() => {}} />,
    );
  });

  it('Steps', async () => {
    await expectNoViolations(
      <Steps current={1}>
        <Steps.Step title="填写信息" />
        <Steps.Step title="确认" />
      </Steps>,
    );
  });

  it('Dropdown', async () => {
    await expectNoViolations(
      <Dropdown menu={[{ key: 'more', label: '更多操作' }]}>
        <Button>更多</Button>
      </Dropdown>,
    );
  });

  it('Tooltip 与 Popconfirm', async () => {
    await expectNoViolations(
      <Tooltip content="提示文案">
        <Button>悬停</Button>
      </Tooltip>,
    );
    await expectNoViolations(
      <Popconfirm title="确认删除？">
        <Button>删除</Button>
      </Popconfirm>,
    );
  });

  it('Alert', async () => {
    await expectNoViolations(
      <Alert variant="warning" title="注意" showIcon>
        这是一条警告提示
      </Alert>,
    );
  });

  it('Modal', async () => {
    await expectNoViolations(
      <Modal open title="确认操作" getContainer={false}>
        <p>是否确认提交当前表单？</p>
      </Modal>,
    );
  });

  it('Drawer', async () => {
    await expectNoViolations(
      <Drawer open title="详情面板" getContainer={false}>
        <p>抽屉主体内容</p>
      </Drawer>,
    );
  });

  it('Popover（收起与展开态）', async () => {
    await expectNoViolations(
      <Popover title="提示卡片" content="卡片详细说明">
        <Button>点击展开</Button>
      </Popover>,
    );
    await expectNoViolations(
      <Popover defaultOpen title="提示卡片" content="卡片详细说明">
        <Button>已展开</Button>
      </Popover>,
    );
  });

  it('Skeleton（组合与独立子组件）', async () => {
    await expectNoViolations(
      <div>
        <Skeleton avatar round />
        <Skeleton.Button />
        <Skeleton.Avatar />
        <Skeleton.Input />
        <Skeleton.Image />
      </div>,
    );
  });

  it('Progress（line / circle / dashboard）', async () => {
    await expectNoViolations(
      <div>
        <Progress percent={60} aria-label="上传进度" />
        <Progress type="circle" percent={100} aria-label="完成进度" />
        <Progress
          type="dashboard"
          percent={40}
          status="exception"
          aria-label="健康度"
        />
      </div>,
    );
  });

  it('补齐存量组件：Form / Tabs / Radio / Upload / Collapse / Layout / Scrollbar / Typography', async () => {
    await expectNoViolations(
      <Form>
        <Form.Item name="username" label="用户名" rules={[{ required: true }]}>
          <Input placeholder="请输入用户名" />
        </Form.Item>
      </Form>,
    );
    await expectNoViolations(
      <Tabs
        defaultActiveKey="1"
        items={[
          { key: '1', label: '概览', children: <div>概览内容</div> },
          { key: '2', label: '详情', children: <div>详情内容</div> },
        ]}
      />,
    );
    await expectNoViolations(
      <Radio.Group
        aria-label="计费周期"
        defaultValue="month"
        options={[
          { label: '按月', value: 'month' },
          { label: '按年', value: 'year' },
        ]}
      />,
    );
    await expectNoViolations(
      <Upload>
        <Button>上传文件</Button>
      </Upload>,
    );
    await expectNoViolations(
      <Collapse
        defaultActiveKey={['1']}
        items={[{ key: '1', label: '基础说明', children: <p>详细正文</p> }]}
      />,
    );
    await expectNoViolations(
      <Layout>
        <Layout.Header>头部</Layout.Header>
        <Layout.Body>主体</Layout.Body>
        <Layout.Footer>底部</Layout.Footer>
      </Layout>,
    );
    await expectNoViolations(
      <Scrollbar maxHeight={120}>
        <p>可滚动正文内容</p>
      </Scrollbar>,
    );
    await expectNoViolations(
      <div>
        <Typography.Title level={2}>标题</Typography.Title>
        <Typography.Paragraph copyable>正文段落</Typography.Paragraph>
        <Typography.Link href="#top">链接</Typography.Link>
      </div>,
    );
  });

  it('新增 P0 组件：Grid / Descriptions / TimePicker / RangePicker / Tree / TreeSelect / Cascader', async () => {
    await expectNoViolations(
      <Row gutter={16}>
        <Col span={12}>左列</Col>
        <Col span={12}>右列</Col>
      </Row>,
    );
    await expectNoViolations(
      <Descriptions
        title="用户信息"
        bordered
        items={[
          { key: '1', label: '姓名', children: '林深' },
          { key: '2', label: '部门', children: '基础架构' },
        ]}
      />,
    );
    await expectNoViolations(
      <TimePicker defaultValue="09:30:00" aria-label="开始时间" />,
    );
    await expectNoViolations(
      <RangePicker
        defaultValue={[new Date(2026, 5, 1), new Date(2026, 5, 15)]}
      />,
    );
    await expectNoViolations(
      <Tree
        checkable
        defaultExpandAll
        treeData={[
          {
            key: 'root',
            title: '总部',
            children: [{ key: 'fe', title: '前端团队' }],
          },
        ]}
      />,
    );
    await expectNoViolations(
      <TreeSelect
        aria-label="选择部门"
        treeData={[
          {
            key: 'root',
            title: '总部',
            children: [{ key: 'fe', title: '前端团队' }],
          },
        ]}
      />,
    );
    await expectNoViolations(
      <Cascader
        aria-label="选择区域"
        options={[
          {
            value: 'zj',
            label: '浙江',
            children: [{ value: 'hz', label: '杭州' }],
          },
        ]}
      />,
    );
  });

  it('新增 P1 组件：Statistic / Timeline / Image / List / AutoComplete / Transfer / Anchor / Affix', async () => {
    await expectNoViolations(
      <Statistic title="活跃用户" value={112893} precision={2} />,
    );
    await expectNoViolations(
      <Timeline
        items={[
          { key: '1', children: '创建服务现场 2026-09-01' },
          { key: '2', color: 'success', children: '初步排查完成 2026-09-02' },
        ]}
      />,
    );
    await expectNoViolations(
      <Image
        src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3C/svg%3E"
        alt="示例图片"
        width={100}
        height={100}
      />,
    );
    await expectNoViolations(
      <List
        header="任务列表"
        dataSource={[
          { id: '1', title: '架构评审', desc: '完成核心模块方案确认' },
        ]}
        renderItem={(item) => (
          <List.Item key={item.id}>
            <List.Item.Meta title={item.title} description={item.desc} />
          </List.Item>
        )}
      />,
    );
    await expectNoViolations(
      <AutoComplete
        aria-label="邮箱自动补全"
        options={[
          { value: 'aura@example.com' },
          { value: 'design@example.com' },
        ]}
      />,
    );
    await expectNoViolations(
      <Transfer
        dataSource={[
          { key: '1', title: '研发部' },
          { key: '2', title: '产品部' },
        ]}
        defaultTargetKeys={['2']}
      />,
    );
    await expectNoViolations(
      <Anchor
        affix={false}
        items={[
          { key: 'sec-1', href: '#sec-1', title: '概览' },
          { key: 'sec-2', href: '#sec-2', title: '细节' },
        ]}
      />,
    );
    await expectNoViolations(
      <Affix offsetTop={12}>
        <Button>固定按钮</Button>
      </Affix>,
    );
  });

  it('新增 P2 组件：ColorPicker / Watermark / FloatButton / Tour / QRCode', async () => {
    await expectNoViolations(<ColorPicker defaultValue="#7c3aed" showText />);
    await expectNoViolations(
      <Watermark content="Aura Design">
        <div style={{ height: 120 }}>受保护内容</div>
      </Watermark>,
    );
    await expectNoViolations(
      <FloatButton tooltip="帮助文档" aria-label="帮助文档" />,
    );
    await expectNoViolations(
      <Tour
        open
        mask={false}
        steps={[{ title: '欢迎使用', description: '快速了解核心功能' }]}
      />,
    );
    await expectNoViolations(<QRCode value="https://aura.example.com" />);
  });
});
