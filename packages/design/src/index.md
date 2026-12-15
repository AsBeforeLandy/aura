---
title: 组件总览
order: 0
toc: content
---

# 组件总览

Aura UI 是基于 **React 18** 的现代化组件库，为构建优雅的中后台界面而生。

<code src="./demo/showcase.tsx" description="6 个场景自动轮播（悬停暂停、点击圆点切换）：基础控件 / 表单输入 / 数据展示 / 反馈提示 / 排版 / 布局。">组件演示墙</code>

## 设计理念

- **紫罗兰视觉语言** — 以 `#7c3aed` 为主色精心调配的色阶，克制而有辨识度
- **CSS Variables 驱动** — 所有设计令牌以 CSS 变量输出，支持运行时切换，零重新构建
- **双模式主题** — 亮色柔和 + 暗色光晕，通过 `data-theme` 一键切换
- **无障碍优先** — 语义化结构、键盘导航、`aria-*` 标注与 `prefers-reduced-motion` 降级
- **TypeScript 完整类型** — 所有 Props 均有 JSDoc 注释，IDE 内即得提示

## 安装

:::code-group

```bash [pnpm]
# pnpm（推荐）
pnpm add @aura-react-comp/design
```

```bash [yarn]
# yarn
yarn add @aura-react-comp/design
```

```bash [npm]
# npm
npm install @aura-react-comp/design
```

:::

## 快速开始

```tsx | pure
import { Button, Space } from '@aura-react-comp/design';
import '@aura-react-comp/design/style.css';

const App = () => (
  <Space>
    <Button variant="primary">开始使用</Button>
    <Button variant="outline">了解更多</Button>
  </Space>
);
```

## 主题定制

组件库内置 `ThemeProvider` 与 `useTheme`，支持亮 / 暗模式切换：

```tsx | pure
import { ThemeProvider } from '@aura-react-comp/design';

export default () => (
  <ThemeProvider defaultTheme="light">
    <Content />
  </ThemeProvider>
);
```

若需自定义主色，直接覆盖 CSS 变量即可（详见[主题定制指南](/guide/theme)）：

```css
:root {
  --aura-primary-700: #7c3aed;
}
```

## 组件索引

共 **65** 个组件文档，按场景分为七类：

### 通用

| 组件                                                   | 说明                                           |
| ------------------------------------------------------ | ---------------------------------------------- |
| [Button 按钮](/components/button)                      | 基础操作按钮，支持多种变体、危险态与尺寸       |
| [Typography 排版](/components/typography)              | 标题、正文、段落与链接，支持复制编辑与省略     |
| [Space 间距](/components/space)                        | 设置元素之间的统一间距，含 Space.Compact       |
| [Divider 分割线](/components/divider)                  | 区隔内容的水平 / 垂直分割线                    |
| [ConfigProvider 全局配置](/components/config-provider) | 统一主题、色板、国际化、尺寸、禁用与局部隔离   |
| [FloatButton 悬浮按钮](/components/float-button)       | 悬浮快捷入口，含 Group 展开与 BackTop 返回顶部 |

### 布局

| 组件                                      | 说明                                       |
| ----------------------------------------- | ------------------------------------------ |
| [Layout 布局](/components/layout)         | 页面级框架：Header / Sider / Body / Footer |
| [Flex 弹性布局](/components/flex)         | 基于 Flexbox 的快速布局容器                |
| [Scrollbar 滚动条](/components/scrollbar) | 自定义样式的滚动容器                       |
| [Grid 栅格](/components/grid)             | 24 栏响应式栅格系统（Row / Col）           |

### 导航

| 组件                                        | 说明                                     |
| ------------------------------------------- | ---------------------------------------- |
| [Menu 导航菜单](/components/menu)           | 侧边与顶部导航菜单，支持折叠与键盘导航   |
| [Breadcrumb 面包屑](/components/breadcrumb) | 展示当前页面的层级路径                   |
| [Pagination 分页](/components/pagination)   | 长列表数据分页器，支持条数切换与快捷跳转 |
| [Steps 步骤条](/components/steps)           | 引导用户按流程完成任务的进度指示         |
| [Dropdown 下拉菜单](/components/dropdown)   | Portal 防裁切的多级下拉操作菜单          |
| [Anchor 锚点](/components/anchor)           | 页面目录锚点导航与滚动高亮指示           |
| [Affix 固钉](/components/affix)             | 将页面元素钉在可视区域顶部或底部         |

### 表单

| 组件                                               | 说明                                         |
| -------------------------------------------------- | -------------------------------------------- |
| [Input 输入框](/components/input)                  | 文本、密码、搜索与组合输入                   |
| [Textarea 文本域](/components/textarea)            | 多行文本输入，支持自适应高度与字数统计       |
| [Select 选择器](/components/select)                | 下拉选择，支持分组、多选、标签与虚拟滚动     |
| [Checkbox 复选框](/components/checkbox)            | 多选场景，含 Checkbox.Group 与半选态         |
| [Radio 单选框](/components/radio)                  | 单选场景，含 Radio.Group 与 Radio.Button     |
| [Switch 开关](/components/switch)                  | 开 / 关状态切换，支持加载态                  |
| [InputNumber 数字输入框](/components/input-number) | 浮点精度安全的步进数字输入控件               |
| [DatePicker 日期选择器](/components/date-picker)   | 零第三方依赖日期与区间选择器（RangePicker）  |
| [TimePicker 时间选择器](/components/time-picker)   | 24/12 小时制时分秒面板选择器                 |
| [AutoComplete 自动完成](/components/auto-complete) | 输入联想与分组建议，支持键盘回填与自定义输入 |

### 表单高级

| 组件                                               | 说明                                     |
| -------------------------------------------------- | ---------------------------------------- |
| [Slider 滑动输入条](/components/slider)            | 数值与区间滑块选择                       |
| [Rate 评分](/components/rate)                      | 星级评分输入，支持半星与键盘操作         |
| [Upload 上传](/components/upload)                  | 文件上传，支持拖拽、进度与图片列表       |
| [Form 表单](/components/form)                      | 表单容器与校验，含 Form.Item / Form.List |
| [TreeSelect 树选择器](/components/tree-select)     | 树形结构下拉单选 / 多选 / 勾选与路径搜索 |
| [Cascader 级联选择器](/components/cascader)        | 多级联展与路径搜索级联选择控件           |
| [Transfer 穿梭框](/components/transfer)            | 双栏穿梭选择，支持搜索、单向模式与分页   |
| [ColorPicker 颜色选择器](/components/color-picker) | HSB/HEX/RGB/Alpha 颜色选择与推荐色板     |

### 数据展示

| 组件                                              | 说明                                           |
| ------------------------------------------------- | ---------------------------------------------- |
| [Tag 标签](/components/tag)                       | 分类标记，含可选中与分组模式                   |
| [Badge 徽标数](/components/badge)                 | 数字、状态点与丝带角标（Badge.Ribbon）         |
| [Avatar 头像](/components/avatar)                 | 用户头像，含 Avatar.Group                      |
| [Tooltip 文字提示](/components/tooltip)           | Portal 12 方位防裁切的轻量文字提示             |
| [Card 卡片](/components/card)                     | 内容分组容器，含 Card.Meta / Card.Grid / 页签  |
| [Collapse 折叠面板](/components/collapse)         | 内容折叠收纳，支持手风琴与动态高度自适应       |
| [Tabs 标签页](/components/tabs)                   | 平级内容切换，支持卡片增删与四方位             |
| [Empty 空状态](/components/empty)                 | 无数据时的占位提示                             |
| [Popover 气泡卡片](/components/popover)           | 点击 / 悬停 / 聚焦触发的富内容气泡浮层         |
| [Segmented 分段控制器](/components/segmented)     | 紧凑单选分段切换控件                           |
| [Table 数据表格](/components/table)               | 全功能表格：筛选、多列排序、固定列、虚拟滚动等 |
| [Descriptions 描述列表](/components/descriptions) | 详情页只读键值对列表，支持响应式列数           |
| [Tree 树形控件](/components/tree)                 | 层次结构展示与级联勾选，支持键盘导航           |
| [Statistic 统计数值](/components/statistic)       | 关键指标数值展示与精准倒计时（Countdown）      |
| [Timeline 时间轴](/components/timeline)           | 垂直时间流记录，支持交替排布、标签与加载态     |
| [Image 图片](/components/image)                   | 图片展示与缩放/旋转/翻转/多图组合预览          |
| [List 列表](/components/list)                     | 通用数据列表，支持分页、栅格与虚拟滚动         |
| [Tour 漫游式引导](/components/tour)               | 镂空遮罩高亮目标元素的分步新手指引             |
| [QRCode 二维码](/components/qr-code)              | 零依赖纯 SVG/Canvas 二维码生成器与状态遮罩     |

### 反馈

| 组件                                                | 说明                                                |
| --------------------------------------------------- | --------------------------------------------------- |
| [Alert 警告提示](/components/alert)                 | 页面内的提示信息与顶部通告                          |
| [Spin 加载中](/components/spin)                     | 加载状态指示器，支持延迟防闪烁与全屏模式            |
| [Message 全局提示](/components/message)             | 轻量的全局反馈，含 message.useMessage               |
| [Notification 通知提醒框](/components/notification) | 四角弹出的消息通知，含 notification.useNotification |
| [Result 结果](/components/result)                   | 完成状态与错误码结果反馈页                          |
| [Popconfirm 气泡确认框](/components/popconfirm)     | 危险操作的气泡二次确认与异步 loading                |
| [Modal 对话框](/components/modal)                   | 模态弹窗、命令式 confirm 与 Modal.useModal          |
| [Drawer 抽屉](/components/drawer)                   | 屏幕边缘滑出面板，支持多层 push 联动                |
| [Skeleton 骨架屏](/components/skeleton)             | 内容加载占位骨架，含独立原子元素与 Node             |
| [Progress 进度条](/components/progress)             | 线形 / 圆形 / 仪表盘进度条，支持分段与渐变色        |
| [Watermark 水印](/components/watermark)             | 防泄密高 DPR 水印层，内置 MutationObserver 防篡改   |
