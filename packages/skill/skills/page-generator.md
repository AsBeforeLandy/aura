---
name: aura-page-generator
description: Use when generating complete pages using Aura components across design, business, and x packages - provides verified templates for common page patterns
---

# Aura 页面生成器

> 所有模板中的组件名、复合结构与 Props 均与 Aura 源码逐项核对；生成新页面时请严格使用 `var(--aura-*)` 令牌，严禁硬编码色值。

## 1. 登录页（`@aura-react-comp/design`）

```tsx
import { Form, Input, Button, Card, Flex } from '@aura-react-comp/design';

function LoginPage() {
  return (
    <Flex
      justify="center"
      align="center"
      style={{ minHeight: '100vh', background: 'var(--aura-bg-secondary)' }}
    >
      <Card
        variant="outlined"
        style={{ width: 400, padding: 'var(--aura-spacing-6)' }}
      >
        <Card.Header>
          <Card.Title>登录 Aura</Card.Title>
        </Card.Header>
        <Card.Body>
          <Form layout="vertical" onFinish={(values) => console.log(values)}>
            <Form.Item
              name="email"
              label="邮箱"
              rules={[{ required: true, message: '请输入邮箱' }]}
            >
              <Input placeholder="your@email.com" />
            </Form.Item>
            <Form.Item
              name="password"
              label="密码"
              rules={[{ required: true, message: '请输入密码' }]}
            >
              <Input.Password placeholder="请输入密码" />
            </Form.Item>
            <Button variant="primary" htmlType="submit" block>
              登录
            </Button>
          </Form>
        </Card.Body>
      </Card>
    </Flex>
  );
}
```

## 2. 仪表盘概览页（`@aura-react-comp/design`）

```tsx
import {
  Card,
  Flex,
  Badge,
  Tag,
  Progress,
  Breadcrumb,
  Typography,
} from '@aura-react-comp/design';

const { Title, Text } = Typography;

function DashboardPage() {
  return (
    <Flex
      direction="column"
      gap="lg"
      style={{ padding: 'var(--aura-spacing-6)' }}
    >
      <Breadcrumb>
        <Breadcrumb.Item href="/">首页</Breadcrumb.Item>
        <Breadcrumb.Item>仪表盘</Breadcrumb.Item>
      </Breadcrumb>

      <Flex gap="md">
        <Card variant="outlined" style={{ flex: 1 }}>
          <Card.Body>
            <Flex justify="between" align="center">
              <Text variant="secondary">活跃用户</Text>
              <Badge count={128} variant="info">
                <Tag variant="primary">本周</Tag>
              </Badge>
            </Flex>
            <Title level={3} style={{ marginTop: 'var(--aura-spacing-3)' }}>
              12,480
            </Title>
            <Progress percent={78} status="active" />
          </Card.Body>
        </Card>

        <Card variant="outlined" style={{ flex: 1 }}>
          <Card.Body>
            <Flex justify="between" align="center">
              <Text variant="secondary">系统健康度</Text>
              <Badge status="success" text="运行正常" />
            </Flex>
            <Title level={3} style={{ marginTop: 'var(--aura-spacing-3)' }}>
              99.95%
            </Title>
            <Progress percent={100} />
          </Card.Body>
        </Card>
      </Flex>
    </Flex>
  );
}
```

## 3. 基础列表页（`@aura-react-comp/design`）

```tsx
import { useState } from 'react';
import {
  Form,
  Input,
  Select,
  Button,
  Pagination,
  Flex,
  Card,
  Tag,
  Empty,
  Modal,
} from '@aura-react-comp/design';

function ListPage() {
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <Flex
      direction="column"
      gap="lg"
      style={{ padding: 'var(--aura-spacing-6)' }}
    >
      <Flex justify="between" align="center">
        <Form layout="inline">
          <Form.Item name="keyword">
            <Input.Search placeholder="搜索关键词" />
          </Form.Item>
          <Form.Item name="status">
            <Select
              placeholder="状态"
              options={[{ value: 'active', label: '活跃' }]}
            />
          </Form.Item>
          <Button variant="primary">查询</Button>
        </Form>
        <Button variant="primary" onClick={() => setCreateOpen(true)}>
          新建条目
        </Button>
      </Flex>

      <Card variant="outlined">
        <Card.Header>
          <Flex justify="between" align="center">
            <Card.Title>数据列表</Card.Title>
            <Tag variant="success">已同步</Tag>
          </Flex>
        </Card.Header>
        <Card.Body>
          <Empty description="暂无数据" />
        </Card.Body>
      </Card>

      <Flex justify="end">
        <Pagination total={100} pageSize={10} />
      </Flex>

      <Modal
        open={createOpen}
        title="新建条目"
        onOk={() => setCreateOpen(false)}
        onCancel={() => setCreateOpen(false)}
      >
        在此放置表单项。
      </Modal>
    </Flex>
  );
}
```

## 4. 中后台 CRUD 列表页（`@aura-react-comp/business`）

```tsx
import { useState } from 'react';
import {
  BusinessProvider,
  PageContainer,
  SearchForm,
  ProTable,
  ModalForm,
} from '@aura-react-comp/business';
import { Button, Form, Input } from 'antd';

function AdminCrudPage() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <BusinessProvider>
      <PageContainer
        title="成员管理"
        extra={
          <Button type="primary" onClick={() => setModalOpen(true)}>
            新建成员
          </Button>
        }
      >
        <SearchForm
          fields={[
            { name: 'keyword', label: '关键词', placeholder: '姓名或邮箱' },
          ]}
          onSearch={(values) => console.log('search', values)}
        />
        <ProTable
          rowKey="id"
          columns={[
            { title: '姓名', dataIndex: 'name' },
            { title: '角色', dataIndex: 'role' },
          ]}
          dataSource={[]}
        />
        <ModalForm
          title="新建成员"
          open={modalOpen}
          onCancel={() => setModalOpen(false)}
          onFinish={async () => {
            setModalOpen(false);
            return true;
          }}
        >
          <Form.Item name="name" label="姓名" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
        </ModalForm>
      </PageContainer>
    </BusinessProvider>
  );
}
```

## 5. AI Agent 对话与审批工作台（`@aura-react-comp/x`）

```tsx
import '@aura-react-comp/x/style.css';
import {
  XProvider,
  Bubble,
  MarkdownContent,
  ToolCallCard,
  ArtifactPanel,
  Sender,
  useXChat,
} from '@aura-react-comp/x';

function AgentWorkspace() {
  const { messages, loading, send, stop } = useXChat({
    onRequest: async ({ message, update }) => {
      update({ content: `收到请求：${message}` });
    },
  });

  return (
    <XProvider>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 420px',
          gap: 'var(--aura-spacing-4)',
          padding: 'var(--aura-spacing-4)',
        }}
      >
        <div>
          <Bubble.List
            items={messages.map((m) => ({
              key: m.id,
              role: m.role,
              content: m.content,
              contentRender:
                m.role === 'assistant'
                  ? (c) => <MarkdownContent>{String(c)}</MarkdownContent>
                  : undefined,
            }))}
          />
          <ToolCallCard
            name="deploy_release"
            status="awaiting-approval"
            args={{ env: 'production' }}
            onApprove={() => console.log('approved')}
            onReject={() => console.log('rejected')}
          />
          <Sender loading={loading} onSubmit={send} onCancel={stop} />
        </div>
        <ArtifactPanel
          title="预览产物"
          type="html"
          content="<h1>Hello Aura</h1>"
        />
      </div>
    </XProvider>
  );
}
```
