---
title: TreeSelect
subtitle: 树选择器
group: 表单高级
category: Components
description: 树型下拉选择控件，支持单选、多选、复选框级联、实时搜索保留祖先路径与防裁切弹层。
order: 4
demo:
  cols: 2
toc: content
---

# TreeSelect 树选择器

类似下拉选择器的树形选择控件，结合浮层防裁切定位与表单上下文联动，适合在有限空间内选择层级数据。

```tsx | pure
import { TreeSelect } from '@aura-react-comp/design';
```

## 何时使用

- 数据具有明显层级结构，需要在下拉框内展开并单选或多选节点时
- 需要实时关键字过滤并自动保留匹配节点祖先路径的场景
- 需要与表单校验状态（`error` / `warning`）、全局尺寸及禁用态自动联动时

## 代码演示

<code src="./demo/basic.tsx" description="最基础的单选树选择器，支持默认全展开与一键清空。">基础用法</code>
<code src="./demo/multiple-search.tsx" description="开启 `treeCheckable`、`showSearch` 与 `maxTagCount`，支持实时搜索并保留祖先路径。">复选多选与搜索过滤</code>

## API

### TreeSelectProps

| 属性                    | 说明                                      | 类型                                                                            | 默认值         |
| ----------------------- | ----------------------------------------- | ------------------------------------------------------------------------------- | -------------- |
| treeData                | 树形数据源                                | `TreeNodeData[]`                                                                | `[]`           |
| fieldNames              | 自定义节点字段映射                        | `TreeFieldNames`                                                                | -              |
| value                   | 当前选中值（受控）                        | `TreeSelectValue`                                                               | -              |
| defaultValue            | 默认选中值（非受控）                      | `TreeSelectValue`                                                               | -              |
| onChange                | 选中值变化回调                            | `(value: TreeSelectValue \| undefined, labelList: ReactNode[], extra?) => void` | -              |
| multiple                | 是否支持多选                              | `boolean`                                                                       | `false`        |
| treeCheckable           | 是否显示复选框进行多选                    | `boolean`                                                                       | `false`        |
| treeCheckStrictly       | 复选框模式下是否取消父子联动              | `boolean`                                                                       | `false`        |
| maxTagCount             | 多选模式下最多展示的标签数量              | `number`                                                                        | -              |
| showSearch              | 是否支持实时搜索过滤                      | `boolean`                                                                       | `false`        |
| searchValue             | 受控搜索关键字                            | `string`                                                                        | -              |
| onSearch                | 搜索输入变化回调                          | `(value: string) => void`                                                       | -              |
| filterTreeNode          | 自定义或关闭本地树过滤                    | `boolean \| ((inputValue: string, treeNode: TreeNodeData) => boolean)`          | `true`         |
| allowClear              | 是否显示一键清除按钮                      | `boolean`                                                                       | `false`        |
| treeDefaultExpandAll    | 默认展开所有树父节点                      | `boolean`                                                                       | `false`        |
| treeDefaultExpandedKeys | 默认展开的树节点 key 列表                 | `string[]`                                                                      | -              |
| treeExpandedKeys        | 受控展开的树节点 key 列表                 | `string[]`                                                                      | -              |
| onTreeExpand            | 树节点展开变化回调                        | `(expandedKeys: string[]) => void`                                              | -              |
| treeLine                | 是否显示树节点连接线                      | `boolean`                                                                       | `false`        |
| treeIcon                | 是否显示树节点图标                        | `boolean`                                                                       | `false`        |
| placeholder             | 占位文本                                  | `string`                                                                        | `'请选择'`     |
| notFoundContent         | 无匹配数据时的展示内容                    | `ReactNode`                                                                     | `'无匹配节点'` |
| size                    | 控件尺寸                                  | `'sm' \| 'md' \| 'lg'`                                                          | `'md'`         |
| disabled                | 是否禁用                                  | `boolean`                                                                       | `false`        |
| status                  | 校验反馈状态                              | `'default' \| 'error' \| 'warning'`                                             | -              |
| open                    | 下拉面板是否展开（受控）                  | `boolean`                                                                       | -              |
| defaultOpen             | 下拉面板默认展开状态（非受控）            | `boolean`                                                                       | `false`        |
| onOpenChange            | 下拉面板显隐变化回调                      | `(open: boolean) => void`                                                       | -              |
| placement               | 弹层展开方位                              | `AnchoredPlacement`                                                             | `'bottomLeft'` |
| getPopupContainer       | 自定义弹层挂载容器（传 `false` 原地渲染） | `OverlayContainer \| ((triggerNode?: HTMLElement) => HTMLElement)`              | -              |
| dropdownClassName       | 下拉面板自定义类名                        | `string`                                                                        | -              |
| dropdownStyle           | 下拉面板自定义样式                        | `CSSProperties`                                                                 | -              |
| className               | 自定义类名                                | `string`                                                                        | -              |
| style                   | 自定义样式                                | `CSSProperties`                                                                 | -              |

继承 `React.AriaAttributes`。
