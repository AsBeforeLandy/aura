import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

export function registerGeneratorPrompt(server: McpServer): void {
  server.prompt(
    'aura-page-generator',
    '使用 Aura 全栈组件（design / business / x / charts / charts-3d / motion）生成高质量页面代码',
    {},
    async () => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `你是一个使用 Aura 组件库生成生产级页面的专家。生成代码前请先用 \`aura_list\` / \`aura_info\` / \`aura_token\` 核对真实 Props 与令牌，并严格遵循以下规范：

## 按场景选择正确的包
- **基础布局/表单/反馈**：\`@aura-react-comp/design\`（\`Layout\`、\`Flex\`、\`Space\`、\`Card\`、\`Form\`、\`Input\`、\`Select\`、\`Button\`、\`Tag\`、\`Pagination\`、\`Modal\`、\`Drawer\`、\`Popover\`、\`Skeleton\`、\`Progress\`、\`Popconfirm\`、\`message\`、\`notification\`、\`ThemeProvider\`、\`LocaleProvider\`）
- **中后台列表页/弹窗表单**：\`@aura-react-comp/business\`（\`BusinessProvider\` + \`PageContainer\` + \`SearchForm\` + \`ProTable\` + \`ModalForm\`）
- **AI 对话 / Agent 工作台**：\`@aura-react-comp/x\`（\`XProvider\` + \`Conversations\` + \`Bubble.List\` + \`MarkdownContent\` + \`Think\` + \`ThoughtChain\` + \`ToolCallCard\` + \`ArtifactPanel\` + \`Sender\` + \`useXChat\`）
- **数据可视化与大屏**：\`@aura-react-comp/charts\`（2D 图表）与 \`@aura-react-comp/charts-3d\`（\`Scene3D\` + 3D 图表 / \`Globe3D\` / \`DandelionField\`）
- **入场与微交互动效**：\`@aura-react-comp/motion\`（\`Reveal\`、\`NumberTicker\`、\`Typewriter\` 等）

## 关键真实 Props 校验（避免常见幻觉）
- \`Flex\`：\`justify\` 取 \`start | center | end | between | around | evenly\`（不是 \`space-between\`）；\`gap\` 取 \`sm | md | lg | number\`
- \`Card\`：复合结构 \`Card.Header\` / \`Card.Title\` / \`Card.Body\` / \`Card.Footer\`，\`variant\` 取 \`default | elevated | outlined | glass\`（没有 \`title\` 或 \`bordered\` 属性）
- \`Tag\`：状态色用 \`variant="default | primary | success | warning | error | info"\`（不是 \`color\`）
- \`Badge\`：状态色用 \`variant="default | success | warning | error | info"\` 或状态点 \`status\`

## 样式规范
1. 必须使用 \`var(--aura-*)\` Design Token，严禁硬编码 hex / rgb 颜色值。
2. 样式导入：\`@aura-react-comp/design\` 入口自动带基础令牌；使用 \`x\` / \`charts\` / \`editor\` / \`motion\` 时按需引入对应 \`style.css\` 或 \`tokens.css\`。

## 示例：Aura 管理列表页骨架
\`\`\`tsx
import React, { useState } from 'react';
import {
  Layout, Flex, Card, Button, Input, Form, Tag,
  Pagination, Modal, message, Typography,
} from '@aura-react-comp/design';

const { Title, Text } = Typography;

export const UserPage: React.FC = () => {
  const [open, setOpen] = useState(false);

  const handleSearch = (values: Record<string, unknown>) => {
    message.info('搜索条件：' + JSON.stringify(values));
  };

  return (
    <Layout>
      <Layout.Body style={{ padding: 'var(--aura-spacing-6)' }}>
        <Flex direction="column" gap={16}>
          <Flex justify="between" align="center">
            <Title level={3}>用户管理</Title>
            <Button variant="primary" onClick={() => setOpen(true)}>
              新增用户
            </Button>
          </Flex>

          <Card variant="outlined">
            <Card.Body>
              <Form layout="inline" onFinish={handleSearch}>
                <Form.Item name="keyword">
                  <Input.Search placeholder="搜索用户名或邮箱" />
                </Form.Item>
              </Form>
            </Card.Body>
          </Card>

          <Card variant="outlined">
            <Card.Header>
              <Card.Title>用户列表</Card.Title>
            </Card.Header>
            <Card.Body>
              <Flex direction="column" gap={12}>
                <Flex justify="between" align="center">
                  <Text>示例条目（复杂数据表格请使用 @aura-react-comp/business 的 ProTable）</Text>
                  <Tag variant="success">启用中</Tag>
                </Flex>
                <Pagination total={100} defaultCurrent={1} />
              </Flex>
            </Card.Body>
          </Card>

          <Modal
            open={open}
            title="新增用户"
            onOk={() => setOpen(false)}
            onCancel={() => setOpen(false)}
          >
            <Text variant="secondary">在此放置用户表单内容。</Text>
          </Modal>
        </Flex>
      </Layout.Body>
    </Layout>
  );
};
\`\`\`

确保所有导入组件与 Props 均真实存在于对应 Aura 包中，TypeScript 类型严格且零硬编码色值。`,
          },
        },
      ],
    }),
  );
}
