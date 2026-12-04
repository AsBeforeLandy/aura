---
'@aura-react-comp/design': minor
---

完成 `@aura-react-comp/design` 1.0 全量完备度治理（共 52 个公开组件，覆盖横切底座统一、17 项源码 Bug 修复、存量组件企业级增强与 6 大核心基础组件新增）：

- **新增 6 大核心基础组件**：`Grid`（`Row` / `Col` 24 栏响应式栅格）、`Descriptions`（详情描述列表）、`TimePicker`（零依赖时间选择器）、`Tree`（树形控件，支持父子级联与半选）、`TreeSelect`（树选择器）与 `Cascader`（级联选择器）。
- **核心存量组件深度增强**：`DatePicker` 新增 `RangePicker` / `showTime` / `picker` 多维度切换 / `presets` 与键盘导航；`Select` 新增 `OptGroup` / `mode="tags"` / 自定义渲染 / 虚拟滚动 / `status`；`Modal` 新增 `confirm/info/success/warning/error` 与 `useModal()`；`message` / `notification` 新增 `useMessage()` / `useNotification()` / `maxCount` / `pauseOnHover`；同步增强 `Tabs`、`Typography`、`Layout`、`Button`、`Card`、`Collapse`、`Tag`、`Badge`、`Avatar`、`Upload`、`Dropdown`、`Popconfirm`、`Popover`、`Tooltip`、`Menu`、`Pagination`、`Steps`、`Breadcrumb`、`Drawer`、`Spin`、`Progress`、`Skeleton`、`Result`、`ConfigProvider`。
- **横切架构统一与 17 项缺陷修复**：抽象统一 `useAnchoredOverlay`（Portal + 12 方位自动翻转防裁切）、`useFocusTrap` 与嵌套 ESC 栈；打通 `FormItemStatusContext` 校验红框与全表单控件 `FormDisabledContext`/`useComponentSize`/`useLocale` 级联；修复 `Layout` 暗色故障并清零全包硬编码色值；补全 52 个组件 100% `jest-axe` 无障碍覆盖。
