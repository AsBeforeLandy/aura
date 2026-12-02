## 变更概述

<!-- 请简明说明本次 PR 解决的问题、核心设计思路与用户可感知的变化 -->

## 变更类型

- [ ] `feat`: 新功能 / 新组件
- [ ] `fix`: 缺陷修复
- [ ] `perf`: 性能优化
- [ ] `refactor`: 代码重构（不改变外部行为）
- [ ] `docs`: 文档 / 示例 / 社区文件更新
- [ ] `test`: 测试用例补充或修复
- [ ] `build` / `ci` / `chore`: 构建、依赖、CI 或工程配置

## 受影响的包

<!-- 例如：@aura-react-comp/design、@aura-react-comp/x、docs 等 -->

-

## 关联 Issue

<!-- 如：Closes #123 或 Refs #456 -->

- Closes #

## 验证说明与界面预览

<!-- 请说明本地验证方式；如涉及 UI / 主题 / 交互变化，请附上亮色与暗色截图或录屏 -->

## 提交前检查清单

- [ ] 本地已在 Node 24 环境下通过完整门禁 `pnpm verify`（`lint` / `format:check:assets` / `typecheck` / `test:coverage` / `build:lib` / `size` / `smoke`）
- [ ] 涉及公开包对外改动时，已运行 `pnpm changeset` 补充变更说明（若无需发版请说明原因）
- [ ] 可访问性（a11y）检查通过：语义化标签、`aria-*` 属性、键盘导航正常；`@aura-react-comp/design` 新增视觉组件已补充 `jest-axe` 用例
- [ ] 样式全部消费 `var(--aura-*)` 设计令牌，无硬编码色值，亮/暗双模式与 `violet` / `ocean` / `sunset` 色板兼容
- [ ] 无新增 `any` 与 `console.log`，公共导出与类型声明齐全
- [ ] 对应文档、示例代码（`demo/`）与单元测试已同步更新
