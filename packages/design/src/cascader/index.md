---
title: Cascader
subtitle: 级联选择器
group: 表单高级
category: Components
description: 多级联动选择控件，支持点击/悬停展开、多选标签、允许选中间层、扁平路径搜索与防裁切浮层。
order: 5
demo:
  cols: 2
toc: content
---

# Cascader 级联选择器

用于从一组有关联的多级数据集合（如省市区、组织部门、类目体系）中进行清晰的分级选择。

```tsx | pure
import { Cascader } from '@aura-react-comp/design';
```

## 何时使用

- 需要从省市区、公司层级、商品分类等多级关联数据中进行单选或多选时
- 希望通过多级联展开列清晰呈现路径关系，同时提供扁平路径关键字搜索时
- 需要与表单校验状态、全局尺寸、禁用上下文及防裁切浮层容器协同工作时

## 代码演示

<code src="./demo/basic.tsx" description="支持悬停展开下一级菜单与一键清空。">基础用法</code>
<code src="./demo/multiple-search.tsx" description="开启 `multiple`、`showSearch` 与 `maxTagCount`，支持多选标签与扁平路径搜索。">多选与路径搜索</code>

## API

### CascaderProps

| 属性              | 说明                                      | 类型                                                                                       | 默认值               |
| ----------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------ | -------------------- |
| options           | 级联选项数据源                            | `CascaderOption[]`                                                                         | `[]`                 |
| value             | 当前选中值（受控）                        | `(string \| number)[] \| (string \| number)[][]`                                           | -                    |
| defaultValue      | 默认选中值（非受控）                      | `(string \| number)[] \| (string \| number)[][]`                                           | -                    |
| onChange          | 选中值变化回调                            | `(value: CascaderValue, selectedOptions?: CascaderOption[] \| CascaderOption[][]) => void` | -                    |
| multiple          | 是否开启多选模式                          | `boolean`                                                                                  | `false`              |
| expandTrigger     | 次级菜单展开触发方式                      | `'click' \| 'hover'`                                                                       | `'click'`            |
| changeOnSelect    | 是否允许选中任意中间层级                  | `boolean`                                                                                  | `false`              |
| showSearch        | 是否开启扁平路径搜索                      | `boolean \| { filter?: (inputValue: string, path: CascaderOption[]) => boolean }`          | `false`              |
| displayRender     | 自定义已选路径展示渲染                    | `(labels: string[], selectedOptions?: CascaderOption[]) => ReactNode`                      | `labels.join(' / ')` |
| allowClear        | 是否显示一键清除按钮                      | `boolean`                                                                                  | `false`              |
| maxTagCount       | 多选模式下最多显示的标签数量              | `number`                                                                                   | -                    |
| fieldNames        | 自定义 label / value / children 字段名    | `CascaderFieldNames`                                                                       | -                    |
| placeholder       | 占位提示文本                              | `string`                                                                                   | `'请选择'`           |
| notFoundContent   | 无匹配选项时的展示内容                    | `ReactNode`                                                                                | `'无匹配选项'`       |
| open              | 下拉面板是否展开（受控）                  | `boolean`                                                                                  | -                    |
| defaultOpen       | 下拉面板默认展开状态（非受控）            | `boolean`                                                                                  | `false`              |
| onOpenChange      | 下拉面板显隐变化回调                      | `(open: boolean) => void`                                                                  | -                    |
| size              | 控件尺寸                                  | `'sm' \| 'md' \| 'lg'`                                                                     | `'md'`               |
| disabled          | 是否禁用                                  | `boolean`                                                                                  | `false`              |
| status            | 校验反馈状态                              | `'default' \| 'error' \| 'warning'`                                                        | -                    |
| placement         | 弹层展开方位                              | `AnchoredPlacement`                                                                        | `'bottomLeft'`       |
| getPopupContainer | 自定义弹层挂载容器（传 `false` 原地渲染） | `OverlayContainer \| ((triggerNode?: HTMLElement) => HTMLElement)`                         | -                    |
| dropdownClassName | 下拉面板自定义类名                        | `string`                                                                                   | -                    |
| dropdownStyle     | 下拉面板自定义样式                        | `CSSProperties`                                                                            | -                    |
| className         | 自定义类名                                | `string`                                                                                   | -                    |
| style             | 自定义样式                                | `CSSProperties`                                                                            | -                    |

### CascaderOption

| 属性     | 说明                 | 类型               | 默认值  |
| -------- | -------------------- | ------------------ | ------- |
| value    | 选项唯一值           | `string \| number` | -       |
| label    | 选项展示内容         | `ReactNode`        | -       |
| children | 子级选项列表         | `CascaderOption[]` | -       |
| disabled | 是否禁用该选项       | `boolean`          | `false` |
| isLeaf   | 是否强制作为叶子节点 | `boolean`          | -       |

### CascaderFieldNames

| 属性     | 说明           | 类型     | 默认值       |
| -------- | -------------- | -------- | ------------ |
| label    | 标签字段名     | `string` | `'label'`    |
| value    | 值字段名       | `string` | `'value'`    |
| children | 子级数组字段名 | `string` | `'children'` |

继承 `React.AriaAttributes`。
