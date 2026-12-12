---
title: AutoComplete
subtitle: 自动完成
group: 表单
category: Components
description: 输入框自动完成组件，支持平铺与分组建议、本地或远程过滤、键盘方向键回填及自定义输入元素。
order: 9
demo:
  cols: 2
toc: content
---

# AutoComplete 自动完成

输入框自动完成组件，在用户输入过程中实时呈现联想建议，同时允许保留任意自由输入值。

```tsx | pure
import { AutoComplete } from '@aura-react-comp/design';
```

## 何时使用

- 需要一个输入框而非严格下拉选择，既支持联想补全又允许自由输入时
- 需要根据输入关键词动态生成邮箱后缀、搜索热词或历史记录建议时
- 需要在多行文本域或定制输入框上叠加智能补全下拉面板时

## 代码演示

<code src="./demo/basic.tsx" description="根据输入前缀动态生成邮箱后缀补全建议。">基础邮箱补全</code>
<code src="./demo/options-group.tsx" description="支持分组选项、自定义大小写过滤、一键清除及表单校验状态。">分组建议与清除/状态</code>
<code src="./demo/custom-input.tsx" description="通过 `children` 接入自定义 `<Textarea>`，并开启 `backfill` 键盘方向键回填。">自定义输入框与键盘回填</code>

## API

### AutoCompleteProps

| 属性                    | 说明                                                            | 类型                                                                       | 默认值          |
| ----------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------- | --------------- |
| value                   | 当前输入值（受控模式）                                          | `string`                                                                   | -               |
| defaultValue            | 默认输入值（非受控模式）                                        | `string`                                                                   | `''`            |
| options                 | 建议选项列表，支持平铺项与分组项混排                            | `AutoCompleteOptionItem[]`                                                 | `[]`            |
| placeholder             | 输入框占位文本                                                  | `string`                                                                   | `'请输入'`      |
| disabled                | 是否禁用（缺省继承表单与全局禁用态）                            | `boolean`                                                                  | `false`         |
| allowClear              | 是否显示清除按钮                                                | `boolean`                                                                  | `false`         |
| size                    | 控件尺寸（缺省继承 `ConfigProvider`）                           | `'sm' \| 'md' \| 'lg'`                                                     | `'md'`          |
| status                  | 校验状态（缺省继承 `Form.Item` 状态）                           | `'error' \| 'warning'`                                                     | -               |
| open                    | 下拉建议面板展开状态（受控）                                    | `boolean`                                                                  | -               |
| defaultOpen             | 下拉建议面板默认展开状态（非受控）                              | `boolean`                                                                  | `false`         |
| filterOption            | 选项过滤规则：`true` 本地匹配；`false` 关闭本地过滤；函数自定义 | `boolean \| ((inputValue: string, option: AutoCompleteOption) => boolean)` | `true`          |
| notFoundContent         | 无匹配建议时展示的内容；传 `null` 不弹出空面板                  | `ReactNode`                                                                | `'无匹配建议'`  |
| backfill                | 使用方向键切换高亮项时是否自动回填输入框                        | `boolean`                                                                  | `false`         |
| autoFocus               | 挂载时是否自动获取焦点                                          | `boolean`                                                                  | `false`         |
| getPopupContainer       | 弹层挂载容器，传 `false` 原地渲染                               | `OverlayContainer`                                                         | `document.body` |
| onChange                | 输入值或选中值变化回调                                          | `(value: string) => void`                                                  | -               |
| onSearch                | 输入内容触发搜索时回调                                          | `(value: string) => void`                                                  | -               |
| onSelect                | 选中某项建议时回调                                              | `(value: string, option: AutoCompleteOption) => void`                      | -               |
| onDropdownVisibleChange | 下拉面板展开或收起回调                                          | `(open: boolean) => void`                                                  | -               |
| onFocus                 | 获取焦点回调                                                    | `FocusEventHandler<HTMLElement>`                                           | -               |
| onBlur                  | 失去焦点回调                                                    | `FocusEventHandler<HTMLElement>`                                           | -               |
| children                | 自定义输入元素（如 `<Textarea>`）                               | `ReactElement`                                                             | -               |
| className               | 自定义根容器类名                                                | `string`                                                                   | -               |
| style                   | 自定义根容器样式                                                | `CSSProperties`                                                            | -               |

继承 `React.AriaAttributes`（`aria-*` 属性）。

### AutoCompleteOption

| 属性     | 说明                         | 类型        | 默认值  |
| -------- | ---------------------------- | ----------- | ------- |
| value    | 选项值                       | `string`    | -       |
| label    | 展示标签（缺省显示 `value`） | `ReactNode` | -       |
| disabled | 是否禁用该选项               | `boolean`   | `false` |

### AutoCompleteOptionGroup

| 属性    | 说明             | 类型                   | 默认值 |
| ------- | ---------------- | ---------------------- | ------ |
| label   | 分组标题         | `ReactNode`            | -      |
| options | 分组下的选项数组 | `AutoCompleteOption[]` | -      |
