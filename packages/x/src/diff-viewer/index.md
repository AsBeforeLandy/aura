---
title: DiffViewer
subtitle: 代码差异审阅
group:
  title: 反馈
  order: 403
category: Components
description: AI 代码修改对比与审阅卡片：内置纯 LCS 逐行差异计算，支持 Unified / Split 双栏切换、变更统计、一键复制与 Accept / Reject 审阅流。
order: 7
demo:
  cols: 1
toc: content
---

# DiffViewer 代码差异审阅

## 何时使用

- AI 编程助手或 Coding Agent 生成补丁（Patch）后，需要向用户直观展示逐行新增与删除差异；
- 需要为用户提供 Unified 紧凑视图与 Split 双栏对照视图的一键切换，以及一键复制修改后源码；
- 需要接入 Human-in-the-Loop 代码审阅流程，由用户明确点击「接受修改」或「拒绝」后驱动后续文件落盘。

## 代码演示

### AI 代码修改审阅

<code src="./demo/basic.tsx" description="模拟 Agent 提交代码重构补丁，展示待审阅状态、行级增删统计与接受 / 拒绝交互。">代码审阅流</code>

### Split 双栏对比与自定义操作

<code src="./demo/split.tsx" description="默认开启 Split 双栏对照模式，并配置最大滚动高度与顶栏自定义扩展区域。">双栏对比</code>

## API

### DiffViewerProps

| 参数            | 说明                                         | 类型                                    | 默认值       |
| --------------- | -------------------------------------------- | --------------------------------------- | ------------ |
| original        | 修改前的原始代码文本                         | `string`                                | -            |
| modified        | 修改后的目标代码文本                         | `string`                                | -            |
| fileName        | 文件路径或标题（缺省时显示「代码变更」）     | `string`                                | -            |
| language        | 代码语言标识（如 `typescript`）              | `string`                                | -            |
| mode            | 受控对比视图模式                             | `'unified' \| 'split'`                  | -            |
| defaultMode     | 非受控默认对比视图模式                       | `'unified' \| 'split'`                  | `'unified'`  |
| onModeChange    | 视图模式切换回调                             | `(mode: DiffViewMode) => void`          | -            |
| showLineNumbers | 是否显示代码行号                             | `boolean`                               | `true`       |
| status          | 审阅状态；传入后展示徽标，终态收起底部操作栏 | `'pending' \| 'accepted' \| 'rejected'` | -            |
| showStats       | 是否在顶栏展示 `+N / -M` 变更统计            | `boolean`                               | `true`       |
| onAccept        | 接受修改回调                                 | `() => void`                            | -            |
| onReject        | 拒绝修改回调                                 | `() => void`                            | -            |
| onCopy          | 复制修改后代码成功后的回调                   | `(content: string) => void`             | -            |
| acceptText      | 接受按钮文案                                 | `string`                                | `'接受修改'` |
| rejectText      | 拒绝按钮文案                                 | `string`                                | `'拒绝'`     |
| maxHeight       | 代码区最大高度，超出后内部滚动               | `number \| string`                      | -            |
| extra           | 顶栏右侧自定义扩展区                         | `ReactNode`                             | -            |
| className       | 自定义类名                                   | `string`                                | -            |
| style           | 自定义内联样式                               | `CSSProperties`                         | -            |

### 工具函数

- `computeLineDiff(original: string, modified: string): DiffLine[]`：零 React 依赖的纯 LCS 逐行差异计算函数，内置前后公共缀裁剪与大文本线性回退保护（核心行积超过 250,000 时自动降级为线性对比，防止阻塞主线程）。
