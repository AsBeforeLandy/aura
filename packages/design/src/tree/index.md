---
title: Tree
subtitle: 树形控件
group: 数据展示
category: Components
description: 展示层级结构数据，支持展开收起、节点选择、复选框级联半选、连接线与键盘导航。
order: 12
demo:
  cols: 2
toc: content
---

# Tree 树形控件

用于呈现清晰的父子层级结构，支持受控与非受控模式下的展开收起、节点选中、复选框父子联动及完整无障碍键盘导航。

```tsx | pure
import { Tree } from '@aura-react-comp/design';
```

## 何时使用

- 展示文件夹、组织架构、分类目录或权限树等层级结构数据时
- 需要对层级节点进行展开/收起、单选/多选或父子级联勾选操作时
- 需要连接线、自定义节点图标或自定义节点标题渲染时

## 代码演示

<code src="./demo/basic.tsx" description="支持默认展开、节点选中与整行高亮。">基础用法</code>
<code src="./demo/checkable-line.tsx" description="开启 `checkable`、`showLine` 与 `showIcon`，自动计算父节点半选态。">复选框级联与连接线</code>

## API

### TreeProps

| 属性                | 说明                              | 类型                                                                                                         | 默认值  |
| ------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------- |
| treeData            | 树形数据源                        | `TreeNodeData[]`                                                                                             | `[]`    |
| fieldNames          | 自定义节点字段映射                | `TreeFieldNames`                                                                                             | -       |
| expandedKeys        | 展开的节点 key 列表（受控）       | `string[]`                                                                                                   | -       |
| defaultExpandedKeys | 默认展开的节点 key 列表（非受控） | `string[]`                                                                                                   | `[]`    |
| defaultExpandAll    | 默认展开所有父节点                | `boolean`                                                                                                    | `false` |
| onExpand            | 展开/收起节点回调                 | `(expandedKeys: string[], info: { node: TreeNodeData; expanded: boolean }) => void`                          | -       |
| selectable          | 是否允许选中节点                  | `boolean`                                                                                                    | `true`  |
| multiple            | 是否支持多选节点                  | `boolean`                                                                                                    | `false` |
| selectedKeys        | 选中的节点 key 列表（受控）       | `string[]`                                                                                                   | -       |
| defaultSelectedKeys | 默认选中的节点 key 列表（非受控） | `string[]`                                                                                                   | `[]`    |
| onSelect            | 点击节点选中回调                  | `(selectedKeys: string[], info: { node: TreeNodeData; selected: boolean }) => void`                          | -       |
| checkable           | 是否在节点前显示复选框            | `boolean`                                                                                                    | `false` |
| checkStrictly       | 复选框是否取消父子级联            | `boolean`                                                                                                    | `false` |
| checkedKeys         | 勾选的节点 key 列表（受控）       | `string[]`                                                                                                   | -       |
| defaultCheckedKeys  | 默认勾选的节点 key 列表（非受控） | `string[]`                                                                                                   | `[]`    |
| onCheck             | 勾选复选框回调                    | `(checkedKeys: string[], info: { node: TreeNodeData; checked: boolean; halfCheckedKeys: string[] }) => void` | -       |
| showLine            | 是否显示层级连接线                | `boolean`                                                                                                    | `false` |
| showIcon            | 是否显示节点图标                  | `boolean`                                                                                                    | `false` |
| blockNode           | 节点内容区是否占满整行            | `boolean`                                                                                                    | `false` |
| filterTreeNode      | 按条件高亮匹配节点                | `(node: TreeNodeData) => boolean`                                                                            | -       |
| titleRender         | 自定义节点标题渲染                | `(node: TreeNodeData) => ReactNode`                                                                          | -       |
| disabled            | 是否禁用整棵树                    | `boolean`                                                                                                    | `false` |
| emptyText           | 空数据时的展示内容                | `ReactNode`                                                                                                  | -       |
| className           | 自定义类名                        | `string`                                                                                                     | -       |
| style               | 自定义样式                        | `CSSProperties`                                                                                              | -       |

### TreeNodeData

| 属性            | 说明                 | 类型             | 默认值  |
| --------------- | -------------------- | ---------------- | ------- |
| key             | 节点唯一标识         | `string`         | -       |
| title           | 节点标题             | `ReactNode`      | -       |
| children        | 子节点列表           | `TreeNodeData[]` | -       |
| disabled        | 是否禁用该节点       | `boolean`        | `false` |
| disableCheckbox | 是否禁用该节点复选框 | `boolean`        | `false` |
| selectable      | 是否允许选中该节点   | `boolean`        | -       |
| icon            | 自定义节点图标       | `ReactNode`      | -       |
| isLeaf          | 是否强制作为叶子节点 | `boolean`        | -       |

### TreeFieldNames

| 属性     | 说明             | 类型     | 默认值       |
| -------- | ---------------- | -------- | ------------ |
| title    | 标题字段名       | `string` | `'title'`    |
| key      | 唯一键字段名     | `string` | `'key'`      |
| children | 子节点数组字段名 | `string` | `'children'` |

继承 `React.AriaAttributes`。
