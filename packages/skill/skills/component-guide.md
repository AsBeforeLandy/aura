---
name: aura-component-guide
description: Use when building UI with Aura component library across all 10 packages - provides component selection guidance, verified API reference, and code examples
---

# Aura 组件使用指南（全 10 包）

## 全包选型矩阵（140+ 组件与模块）

根据业务场景先选对包，再用 MCP 工具（`aura_list` / `aura_info` / `aura_doc`）核对精确 Props：

### 1. 基础组件 `@aura-react-comp/design`（46 组件 + 双轴主题 + 全量 i18n，零 antd 依赖）

- **通用**: `Button`, `Typography` (`Title`/`Text`/`Paragraph`), `Space`, `Divider`, `ConfigProvider` (`useConfig`)
- **表单**: `Input` (`Password`/`Search`/`Group`), `InputNumber`, `DatePicker`, `Textarea`, `Select`, `Checkbox` (`CheckboxGroup`), `Radio` (`RadioGroup`), `Segmented`, `Switch`, `Slider`, `Rate`, `Upload` (`Dragger`), `Form` (`Form.Item`, `Form.List`)
- **数据展示**: `Table`, `Tag` (`TagCheckable`/`TagGroup`), `Badge`, `Avatar` (`AvatarGroup`), `Tooltip`, `Popover`, `Card` (`Header`/`Title`/`Body`/`Actions`/`Footer`/`Cover`), `Collapse` (`Item`), `Tabs` (`Tab`), `Empty`, `Skeleton` (`Button`/`Avatar`/`Input`/`Image`)
- **反馈**: `Alert`, `Spin`, `Progress`, `Modal`, `Drawer`, `Popconfirm`, `Result`, `message`, `notification`
- **导航**: `Menu` (`Item`/`SubMenu`/`Group`), `Breadcrumb` (`Item`), `Pagination`, `Steps` (`Step`), `Dropdown`
- **布局**: `Layout` (`Header`/`Body`/`Sider`/`Footer`), `Flex`, `Scrollbar`
- **上下文**: `ConfigProvider` / `useConfig`（一站式整合主题/语言/尺寸）, `ThemeProvider` / `useTheme`（明暗 × 色板双轴）, `LocaleProvider` / `useLocale`（`zhCN` / `enUS` 全量接入）

### 2. 扩展生态包（9 个）

- **`@aura-react-comp/business`**（9 项，基于 antd v6）：`BusinessProvider`, `PageContainer`, `SearchForm`, `ProTable`, `ModalForm`, `CascaderPanel`, `WeekTimeRange`, `YearCalendar`, `PdfViewer`
- **`@aura-react-comp/x`**（24 项，零 antd 依赖独立 AI / Agentic UI，需 `import '@aura-react-comp/x/style.css'`）：`XProvider`/`useXContext`, `Bubble` (`Bubble.List`), `Sender`, `Attachments`, `FileCard`, `MarkdownContent`, `Welcome`, `Prompts`, `Suggestion`, `Think`, `ThoughtChain`, `ToolCallCard`, `ArtifactPanel`, `Actions`, `Conversations`, `Folder`, `Sources`, `CodeHighlighter`, `Mermaid`, `XNotification`/`useNotification`, `useXChat`, `useXStream`, `useAgent`, `adapters` (`createOpenAIAdapter`/`createAnthropicAdapter`/`createVercelAIAdapter`)
- **`@aura-react-comp/motion`**（30 项，需 `import '@aura-react-comp/motion/tokens.css'`）：`Slide`/`Fade`/`Zoom`/`Collapse`, `Reveal`, `NumberTicker`, `SplitText`, `Typewriter`, `TextShimmer`, `TypingDots`, `Aurora`, `TiltCard`, `FlipList`, `Draggable`, `Reorder`, `Confetti` 等
- **`@aura-react-comp/charts`**（18 图表 + `<Chart option>` + 导出/联动/图例筛选，需 `import '@aura-react-comp/charts/style.css'`）：`LineChart`, `BarChart`, `AreaChart`, `PieChart`, `ComboChart`, `ScatterChart`, `RadarChart`, `HeatmapChart`, `CandlestickChart`, `FunnelChart`, `WaterfallChart`, `TreemapChart`, `TreeChart`, `SankeyChart`, `GraphChart`, `GaugeChart`, `RingProgress`, `Sparkline`, `Chart`, `ChartSyncProvider`/`useChartSync`, `exportChartSvg`/`exportChartDataUrl`/`downloadChart`/`useChartExport`
- **`@aura-react-comp/charts-3d`**（`Scene3D` + `Tooltip3D` + 13 3D 组件，React peer `^18.0.0`）：`Scene3D`, `Tooltip3D`, `Bar3D`, `Pie3D`, `Ribbon3D`, `Funnel3D`, `Radar3D`, `Scatter3D`, `Surface3D`, `Voxel3D`, `Network3D`, `Globe3D`, `ParticleField`, `DandelionField`, `AuroraWave3D`
- **`@aura-react-comp/editor`**（Tiptap v3，需 `import '@aura-react-comp/editor/style.css'`）：`Editor`, `Toolbar`
- **`@aura-react-comp/icons`**（75+ 紫罗兰图标）、**`@aura-react-comp/request`**（零依赖 Fetch 客户端，含 `createRequest`/拦截器/重试/AbortSignal）、**`@aura-react-comp/shared`**（`classNames` / `prefixCls` / 令牌工具）

## 核心模式与避坑约束

### 1. 复合组件（禁止拆散或臆造扁平属性）

- `Card` 必须使用 `Card.Header` / `Card.Title` / `Card.Body` / `Card.Footer`，**没有** `title` prop；`variant` 仅支持 `default | elevated | outlined | glass`（**没有** `bordered`）；`Card.Title` **没有** `level` prop。
- `Flex` 的 `justify` 仅支持 `start | center | end | between | around | evenly`（**不是** `space-between`）；`gap` 支持 `sm | md | lg | number`。
- `Tag` 使用 `variant="default | primary | success | warning | error | info"`（**不是** `color`）。
- `Badge` 使用 `variant="default | success | warning | error | info"`（**没有** `primary`）或状态点 `status`。
- `Typography.Text` 加粗使用 `strong`（**没有** `bold`）。

### 2. 受控 / 非受控

表单与浮层组件均遵循统一约定：

- 表单受控：`value` + `onChange`；非受控：`defaultValue`
- 浮层受控：`open` + `onOpenChange` / `onCancel` / `onClose`；非受控：`defaultOpen`（如 `Popover`）

### 3. 双轴主题与国际化

```tsx
import { ThemeProvider, LocaleProvider, zhCN } from '@aura-react-comp/design';

export function AppRoot({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider defaultTheme="light" defaultPalette="violet">
      <LocaleProvider locale={zhCN}>{children}</LocaleProvider>
    </ThemeProvider>
  );
}
```

## 高频组件速查

### Button

`variant`: `default | primary | dashed | text | link`，`size`: `sm | md | lg`

```tsx
<Button variant="primary" size="md">
  提交
</Button>
```

### Input / Form

```tsx
<Form layout="vertical" onFinish={handleSubmit}>
  <Form.Item
    name="username"
    label="用户名"
    rules={[{ required: true, message: '请输入用户名' }]}
  >
    <Input placeholder="请输入" />
  </Form.Item>
  <Form.Item name="keyword">
    <Input.Search placeholder="搜索" onSearch={handleSearch} />
  </Form.Item>
</Form>
```

### Modal / Drawer / Popover（轻量零 antd 依赖）

```tsx
import { Modal, Drawer, Popover, Button } from '@aura-react-comp/design';

<Modal
  open={open}
  title="确认发布"
  confirmLoading={submitting}
  onOk={handleOk}
  onCancel={() => setOpen(false)}
>
  发布后将立即生效。
</Modal>

<Drawer open={drawerOpen} title="详情配置" placement="right" onClose={() => setDrawerOpen(false)}>
  抽屉内容
</Drawer>

<Popover title="说明" content="支持 click / hover / focus 三种触发方式" trigger="hover">
  <Button>悬停查看</Button>
</Popover>
```

### Skeleton / Progress

```tsx
import { Skeleton, Progress } from '@aura-react-comp/design';

<Skeleton loading={loading} active avatar paragraph={{ rows: 3 }}>
  <div>真实业务内容</div>
</Skeleton>

<Progress percent={68} status="active" />
<Progress type="circle" percent={100} />
```

### Message / Notification（静态方法）

```tsx
import { message, notification } from '@aura-react-comp/design';

message.success('操作成功');
notification.success({
  title: '任务完成',
  content: '产物构建已通过全部校验。',
});
```
