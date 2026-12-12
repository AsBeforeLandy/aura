---
title: Transfer
subtitle: 穿梭框
group: 表单高级
category: Components
description: 双栏穿梭选择框，支持搜索过滤、全选半选、单向移除模式、分页、自定义行渲染与表单校验状态联动。
order: 6
demo:
  cols: 1
toc: content
---

# Transfer 穿梭框

双栏穿梭选择框，用直观的方式在两栏中筛选、勾选并移动元素，完成集合分配与权限配置。

```tsx | pure
import { Transfer } from '@aura-react-comp/design';
```

## 何时使用

- 需要在多个备选项中多选并清晰对比“待选”与“已选”两栏内容时
- 需要为角色分配权限、为群组添加成员或批量配置字段列时
- 备选数据量较大，需要配合搜索过滤或分页浏览提升选择效率时

## 代码演示

<code src="./demo/basic.tsx" description="最基本的双栏穿梭用法，支持全选、半选与单个选项禁用。">基础双栏穿梭</code>
<code src="./demo/search-custom.tsx" description="开启 `showSearch` 搜索过滤，配合 `render` 自定义行渲染与 `footer` 自定义页脚。">搜索、自定义渲染与页脚</code>
<code src="./demo/oneway-pagination.tsx" description="设置 `oneWay` 启用单向移除模式，并配合 `pagination` 处理较多条目。">单向模式与分页</code>

## API

### TransferProps

| 属性                | 说明                                                            | 类型                                                                                   | 默认值                           |
| ------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------- | -------------------------------- |
| dataSource          | 数据源，其中的数据将会被渲染到左侧栏（`targetKeys` 指定的除外） | `T[]`                                                                                  | `[]`                             |
| targetKeys          | 显示在右侧栏数据的 key 集合（受控）                             | `string[]`                                                                             | -                                |
| defaultTargetKeys   | 默认显示在右侧栏数据的 key 集合（非受控）                       | `string[]`                                                                             | `[]`                             |
| selectedKeys        | 当前选中项的 key 集合（受控）                                   | `string[]`                                                                             | -                                |
| defaultSelectedKeys | 默认选中项的 key 集合（非受控）                                 | `string[]`                                                                             | `[]`                             |
| titles              | 左右标题集合，顺序从左至右                                      | `[ReactNode, ReactNode]`                                                               | `['源列表', '目标列表']`         |
| operations          | 操作按钮文案集合，顺序从上至下                                  | `[string, string]`                                                                     | -                                |
| showSearch          | 是否显示搜索框                                                  | `boolean`                                                                              | `false`                          |
| filterOption        | 自定义搜索过滤函数                                              | `(inputValue: string, item: T, direction: TransferDirection) => boolean`               | -                                |
| searchPlaceholder   | 搜索框占位文本                                                  | `string`                                                                               | `'请输入搜索内容'`               |
| showSelectAll       | 是否展示全选勾选框                                              | `boolean`                                                                              | `true`                           |
| oneWay              | 是否展示为单向样式（右侧仅保留删除按钮）                        | `boolean`                                                                              | `false`                          |
| disabled            | 是否禁用（缺省继承表单与全局禁用态）                            | `boolean`                                                                              | `false`                          |
| status              | 校验状态（缺省继承 `Form.Item` 状态）                           | `'error' \| 'warning'`                                                                 | -                                |
| pagination          | 是否启用分页，传 `true` 时默认每页 10 条                        | `boolean \| TransferPaginationConfig`                                                  | `false`                          |
| render              | 每行数据渲染函数                                                | `(item: T) => TransferRenderResult`                                                    | `item => item.title ?? item.key` |
| footer              | 底部自定义渲染函数                                              | `(props: { direction: TransferDirection }) => ReactNode`                               | -                                |
| listStyle           | 两栏自定义样式，支持对象或按方向返回样式的函数                  | `CSSProperties \| ((info: { direction: TransferDirection }) => CSSProperties)`         | -                                |
| locale              | 局部覆写组件内置文案                                            | `Partial<TransferLocale>`                                                              | -                                |
| onChange            | 选项在两栏之间转移时的回调                                      | `(nextTargetKeys: string[], direction: TransferDirection, moveKeys: string[]) => void` | -                                |
| onSelectChange      | 选中项发生改变时的回调                                          | `(sourceSelectedKeys: string[], targetSelectedKeys: string[]) => void`                 | -                                |
| onSearch            | 搜索框内容改变时的回调                                          | `(direction: TransferDirection, value: string) => void`                                | -                                |
| className           | 自定义根容器类名                                                | `string`                                                                               | -                                |
| style               | 自定义根容器样式                                                | `CSSProperties`                                                                        | -                                |

### TransferItem

| 属性        | 说明         | 类型      | 默认值  |
| ----------- | ------------ | --------- | ------- |
| key         | 唯一标识键   | `string`  | -       |
| title       | 展示标题     | `string`  | -       |
| description | 补充描述信息 | `string`  | -       |
| disabled    | 是否禁用该项 | `boolean` | `false` |

### TransferPaginationConfig

| 属性     | 说明                 | 类型      | 默认值 |
| -------- | -------------------- | --------- | ------ |
| pageSize | 每页显示条数         | `number`  | `10`   |
| simple   | 是否使用简洁分页模式 | `boolean` | `true` |
