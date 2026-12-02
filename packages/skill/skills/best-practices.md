---
name: aura-best-practices
description: Use when reviewing or optimizing Aura component usage - covers cross-package selection, accessibility, performance, and MCP AI workflow best practices
---

# Aura 最佳实践

## 组件与包选型指南

| 场景                 | 推荐组件 & 包                                         | 原因                                             |
| -------------------- | ----------------------------------------------------- | ------------------------------------------------ |
| 轻量操作反馈         | `message`（`@aura-react-comp/design`）                | 轻量提示，不打断当前操作流                       |
| 重要系统通知         | `notification`（`@aura-react-comp/design`）           | 带标题与操作区，适合异步结果提醒                 |
| 危险操作二次确认     | `Popconfirm`（`@aura-react-comp/design`）             | 气泡就地确认，避免过重模态阻断                   |
| 富内容悬停/点击说明  | `Popover`（`@aura-react-comp/design`）                | 比 `Tooltip` 承载更多结构化内容与交互            |
| 轻量对话框 / 侧边栏  | `Modal` / `Drawer`（`@aura-react-comp/design`）       | 零 antd 依赖，自带 Portal、ESC、遮罩锁定与 i18n  |
| 内容加载占位 / 进度  | `Skeleton` / `Progress`（`@aura-react-comp/design`）  | 优于全屏 `Spin`，保持布局稳定与进度反馈          |
| 中后台列表与弹窗表单 | `ProTable` / `SearchForm` / `ModalForm`（`business`） | 基于 antd v6，免去重复封装查询、分页与表单校验   |
| AI 对话与 Agent 审批 | `Bubble` / `ToolCallCard` / `ArtifactPanel`（`x`）    | 覆盖流式输出、MCP 工具人工审批与 HTML 沙箱预览   |
| 2D / 3D 数据可视化   | `charts` / `charts-3d`                                | 共享 `--aura-*` 令牌；3D 组件自动具备 WebGL 降级 |
| 结果页 / 步骤 / 折叠 | `Result` / `Steps` / `Tabs` / `Collapse`（`design`）  | 清晰状态表达、分步引导与空间收敛                 |

## 可访问性 (a11y)

1. 优先使用 Aura 内置语义角色（`Modal`/`Drawer` 已自动绑定 `role="dialog"`、`aria-modal` 与 `aria-labelledby`）。
2. 表单字段必须通过 `Form.Item` 的 `label` 建立关联；纯图标按钮必须补充 `aria-label`。
3. 配合 `LocaleProvider`（`zhCN` / `enUS`）确保关闭按钮、分页与空状态的无障碍文案与页面语言一致。
4. 动效组件（`@aura-react-comp/motion`）与 `Skeleton` 均遵循 `prefers-reduced-motion`；自定义过渡同样应避免纯装饰性闪烁。
5. 键盘导航：所有交互控件应支持 Tab 聚焦，浮层支持 ESC 关闭。

## 性能与交付优化

1. 样式按需引入：`@aura-react-comp/design` 入口自带基础令牌；使用 `x`、`charts`、`editor` 时单独引入其 `style.css`，使用 `motion` 时引入 `@aura-react-comp/motion/tokens.css`。
2. 列表数据量大时使用 `Pagination` 分页或 `Scrollbar`；`message` / `notification` 通过静态方法按需挂载。
3. 使用 `@aura-react-comp/motion` 时从该包导入编排 API，不要在业务代码中直接依赖 `motion/react`。
4. `@aura-react-comp/charts-3d` 的 `ParticleField` / `DandelionField` 自带画布无需再包 `Scene3D`；其余 3D 图表包裹在 `Scene3D` 中以获得自适应尺寸与 WebGL 不可用降级。
5. 所有发布包已注入 `'use client'` 指令，可在 Next.js App Router 等 SSR / RSC 场景安全使用。

## AI + MCP 协同工作流

1. **先查后写**：不确定组件名或 Props 时，先调用 `aura_list` / `aura_info` / `aura_doc` 核对真实签名，绝不臆造属性（如不存在 `Flex justify="space-between"`、`Card title`、`Tag color`）。
2. **令牌优先**：通过 `aura_token` 查询真实的 `--aura-*`、`--aura-x-*`、`--aura-motion-*` 变量，严禁硬编码 hex / rgb 颜色值。
3. **保持复合结构**：使用 `Card.Header/Body`、`Form.Item`、`Bubble.List`、`Layout.Body` 等复合组件结构，不要拆散导入。
4. **通过 CSS Variables 定制主题**：在 `:root` 或局部容器覆写变量，不要修改组件内部源码或写脆弱的后代 hack 选择器。
