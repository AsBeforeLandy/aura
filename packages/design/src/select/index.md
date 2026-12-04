---
title: Select
subtitle: 选择器
group: 表单
category: Components
description: 下拉选择器，支持 Portal 防裁切、分组选项、多选标签、自由输入、自定义渲染、表单状态联动与虚拟滚动。
order: 2
demo:
  cols: 2
toc: content
---

# Select 选择器

下拉选择器，支持 Portal 防裁切定位、分组选项、多选与标签输入、自定义渲染、表单校验状态联动以及大数据量虚拟滚动。

```tsx | pure
import { Select } from '@aura-react-comp/design';
```

## 何时使用

- 弹出一个下拉菜单供用户选择单个或多个选项时
- 需要对选项进行分组、搜索过滤或允许用户自由输入创建标签时
- 需要渲染上千条选项并保持滚动流畅，或在滚动容器内防裁切弹出时

## 代码演示

<code src="./demo/basic.tsx" description="最基本的单选用法。">基本用法</code>
<code src="./demo/variant.tsx" description="提供 `default`、`filled`、`bordered` 三种变体样式。">变体样式</code>
<code src="./demo/size.tsx" description="提供 `sm`、`md`、`lg` 三种尺寸。">尺寸</code>
<code src="./demo/controlled.tsx" description="通过 `value` + `onChange` 受控使用，或通过 `defaultValue` 非受控使用。">受控与非受控</code>
<code src="./demo/multiple.tsx" description="设置 `multiple` 或 `mode=&quot;multiple&quot;` 开启多选模式。">多选模式</code>
<code src="./demo/search.tsx" description="设置 `searchable` 属性开启搜索过滤功能。">可搜索</code>
<code src="./demo/clearable.tsx" description="设置 `allowClear`（或 `clearable`）属性，选中后显示清除按钮。">可清除</code>
<code src="./demo/disabled.tsx" description="支持整个组件禁用，也支持单个选项禁用。">禁用</code>
<code src="./demo/loading.tsx" description="设置 `loading` 属性显示加载状态。">加载中</code>
<code src="./demo/label-in-value.tsx" description="`labelInValue` 取值携带 label；`maxTagCount` 多选超出收敛为 `+N...`。">取值带 label 与标签收敛</code>
<code src="./demo/remote-search.tsx" description="`filterOption={false}` 关闭本地过滤，配合 `onSearch` 实现远程搜索。">远程搜索</code>
<code src="./demo/group-custom.tsx" description="支持 `SelectOptionGroup` 分组、自定义选项内容、自定义标签与自定义下拉拓展区域。">分组与自定义渲染</code>
<code src="./demo/tags-status.tsx" description="`mode=&quot;tags&quot;` 自由输入标签、`status` 校验反馈以及千级数据轻量虚拟滚动。">标签模式、状态与虚拟滚动</code>

## API

### SelectProps

| 属性                  | 说明                                                                                            | 类型                                                                 | 默认值         |
| --------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | -------------- |
| options               | 选项列表，支持普通选项与分组选项混合配置                                                        | `(SelectOption \| SelectOptionGroup)[]`                              | -              |
| value                 | 当前值（受控）；`labelInValue` 时为 `{ value, label }` 形态                                     | `SelectOutValue`                                                     | -              |
| defaultValue          | 默认值（非受控）；`labelInValue` 时为 `{ value, label }` 形态                                   | `SelectOutValue`                                                     | -              |
| mode                  | 选择模式：多选或可自由创建标签（优先于 `multiple`）                                             | `'multiple' \| 'tags'`                                               | -              |
| multiple              | 是否多选（兼容旧用法，等价于 `mode="multiple"`）                                                | `boolean`                                                            | `false`        |
| variant               | 变体样式                                                                                        | `'default' \| 'filled' \| 'bordered'`                                | `'default'`    |
| size                  | 尺寸（缺省继承 `ConfigProvider`）                                                               | `'sm' \| 'md' \| 'lg'`                                               | `'md'`         |
| status                | 校验状态（缺省自动继承 `Form.Item` 校验状态）                                                   | `'error' \| 'warning'`                                               | -              |
| labelInValue          | 取值是否携带 label（影响 `value` / `defaultValue` / `onChange`）                                | `boolean`                                                            | `false`        |
| searchable            | 是否可搜索（`mode="tags"` 时自动启用）                                                          | `boolean`                                                            | `false`        |
| allowClear            | 是否可清除（与 `clearable` 兼容等价）                                                           | `boolean`                                                            | `false`        |
| clearable             | 是否可清除（兼容旧用法）                                                                        | `boolean`                                                            | `false`        |
| filterOption          | 过滤行为：`true` 默认本地过滤；`false` 关闭本地过滤（配合 `onSearch` 远程搜索）；函数自定义匹配 | `boolean \| ((inputValue: string, option: SelectOption) => boolean)` | `true`         |
| onSearch              | 搜索输入变化回调                                                                                | `(value: string) => void`                                            | -              |
| maxTagCount           | 多选模式下最多显示的标签数量，超出以 `+N...` 收敛                                               | `number`                                                             | -              |
| notFoundContent       | 下拉列表为空时展示的内容                                                                        | `ReactNode`                                                          | `无匹配选项`   |
| placeholder           | 占位文本                                                                                        | `string`                                                             | -              |
| open                  | 下拉面板展开状态（受控）                                                                        | `boolean`                                                            | -              |
| defaultOpen           | 下拉面板默认展开状态（非受控）                                                                  | `boolean`                                                            | `false`        |
| onOpenChange          | 下拉面板展开状态变化回调                                                                        | `(open: boolean) => void`                                            | -              |
| placement             | 下拉面板弹出方位                                                                                | `AnchoredPlacement`                                                  | `'bottomLeft'` |
| popupMatchSelectWidth | 下拉面板宽度是否与选择器同宽                                                                    | `boolean`                                                            | `true`         |
| getPopupContainer     | 弹层挂载容器（缺省继承 `ConfigProvider`，传 `false` 原地渲染）                                  | `OverlayContainer \| ((trigger?: HTMLElement) => HTMLElement)`       | `body`         |
| popupClassName        | 下拉面板自定义类名                                                                              | `string`                                                             | -              |
| popupStyle            | 下拉面板自定义样式                                                                              | `CSSProperties`                                                      | -              |
| optionRender          | 自定义选项内容渲染                                                                              | `(option: SelectOption) => ReactNode`                                | -              |
| tagRender             | 自定义多选/标签模式下的已选标签渲染                                                             | `(props: SelectTagRenderProps) => ReactNode`                         | -              |
| dropdownRender        | 自定义下拉面板外层包裹内容                                                                      | `(menu: ReactNode) => ReactNode`                                     | -              |
| virtual               | 是否启用轻量虚拟滚动                                                                            | `boolean`                                                            | `false`        |
| listHeight            | 虚拟滚动列表视口高度（px）                                                                      | `number`                                                             | `256`          |
| listItemHeight        | 虚拟滚动单项高度（px）                                                                          | `number`                                                             | `36`           |
| disabled              | 是否禁用（缺省继承表单禁用态）                                                                  | `boolean`                                                            | `false`        |
| loading               | 是否加载中                                                                                      | `boolean`                                                            | `false`        |
| onChange              | 值变化回调                                                                                      | `(value: SelectOutValue) => void`                                    | -              |

继承 `React.AriaAttributes`（`aria-*` 属性）。
