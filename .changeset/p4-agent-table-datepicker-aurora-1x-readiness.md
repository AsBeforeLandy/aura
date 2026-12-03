---
'@aura-react-comp/x': minor
'@aura-react-comp/design': minor
'@aura-react-comp/charts-3d': minor
'@aura-react-comp/cli': patch
---

完成 P4 1.0 准入前夜四线演进（Agent 运行时闭环、零 AntD Table/DatePicker、3D 极光氛围与离屏降帧、1.0 工程防线）：

- **`@aura-react-comp/x`**：新增零依赖 Agent 运行时编排 Hook `useAgent`（支持多步推理循环、工具自动执行与耗时统计、`requiresApproval` 人工审批暂停与 `approveToolCall` / `rejectToolCall` 自动续跑、`maxSteps` 防死循环、`stop`/`reset`）；增强 OpenAI / Anthropic 流式适配器的 `tool_calls` 跨分片增量解析与 `onToolCall` 归并回调；升级官方 `examples/ai-agent-workbench` 真实接入 `useAgent`。
- **`@aura-react-comp/design`**：补齐零 AntD 依赖的轻量数据表格 `Table`（列排序、行多选全选/半选、`Pagination` / `Empty` / `Spin` 集成、`aria-sort` 无障碍）与零第三方日期库的选择器 `DatePicker`（原生 `Date` 42 格月历、`minDate`/`maxDate`/`disabledDate`、中英 `zhCN`/`enUS` 完整国际化），补齐“零 AntD 独立搭常规中后台”的最后两块高频拼图。
- **`@aura-react-comp/charts-3d`**：新增令牌驱动自定义 GLSL ES 1.00 丝绸极光波浪背景组件 `AuroraWave3D`（自动跟随亮/暗模式与三套色板、鼠标微视差、`prefers-reduced-motion` 与 CSS 降级）；`Scene3D` 新增硬件性能分级 `performance` 与 `IntersectionObserver` 离屏自动暂停渲染 `pauseWhenHidden`，显著降低多 3D 同屏 GPU 负载。
- **`@aura-react-comp/cli`**：同步最新全包组件元数据索引、Skill 指南与 `llms.txt` 离线资产。
