---
title: Modal
subtitle: 对话框
group: 反馈
category: Components
description: 模态对话框，在不跳转页面的情况下承载确认、表单或详情反馈。
order: 6
demo:
  cols: 2
toc: content
---

# Modal 对话框

模态对话框，用于承载需要用户处理事务且不希望跳转页面的交互场景。

```tsx | pure
import { Modal } from '@aura-react-comp/design';
```

## 何时使用

- 需要用户进行重要操作确认或信息录入，且希望保留当前页面上下文时
- 需要集中展示详细信息或异步提交反馈（配合 `confirmLoading`）时
- 配合 `LocaleProvider` 自动切换多语言默认按钮与关闭无障碍标签

## 代码演示

<code src="./demo/basic.tsx" description="最基本的对话框用法，支持异步提交加载态。">基础用法</code>
<code src="./demo/custom.tsx" description="垂直居中、自定义宽度以及隐藏或自定义底部操作栏。">居中与自定义页脚</code>
<code src="./demo/confirm.tsx" description="使用 Modal.confirm、Modal.info 与 Modal.useModal() 发起命令式弹窗，onOk 返回 Promise 时自动展示确认加载态。">命令式弹窗与异步确认</code>

## API

### ModalProps

| 属性           | 说明                                         | 类型                                          | 默认值   |
| -------------- | -------------------------------------------- | --------------------------------------------- | -------- |
| open           | 是否显示对话框                               | `boolean`                                     | `false`  |
| title          | 对话框标题                                   | `ReactNode`                                   | -        |
| children       | 对话框主体内容                               | `ReactNode`                                   | -        |
| footer         | 底部内容；传 `null` 隐藏，默认渲染确认与取消 | `ReactNode`                                   | -        |
| onOk           | 点击确认按钮的回调                           | `(e: MouseEvent<HTMLButtonElement>) => void`  | -        |
| onCancel       | 点击遮罩、关闭按钮、取消按钮或按 ESC 的回调  | `(e?: MouseEvent \| KeyboardEvent) => void`   | -        |
| afterClose     | 对话框完全关闭后的回调                       | `() => void`                                  | -        |
| okText         | 确认按钮文案                                 | `ReactNode`                                   | 语言包值 |
| cancelText     | 取消按钮文案                                 | `ReactNode`                                   | 语言包值 |
| confirmLoading | 确认按钮是否处于加载态                       | `boolean`                                     | `false`  |
| width          | 对话框宽度                                   | `number \| string`                            | `520`    |
| zIndex         | 对话框层级 `z-index`                         | `number`                                      | `1000`   |
| centered       | 是否垂直居中展示                             | `boolean`                                     | `false`  |
| closable       | 是否显示右上角关闭按钮                       | `boolean`                                     | `true`   |
| maskClosable   | 点击遮罩层是否允许关闭                       | `boolean`                                     | `true`   |
| keyboard       | 是否支持按 ESC 键关闭                        | `boolean`                                     | `true`   |
| destroyOnClose | 关闭时是否销毁子元素                         | `boolean`                                     | `false`  |
| getContainer   | 挂载容器节点；传 `false` 原地渲染            | `HTMLElement \| (() => HTMLElement) \| false` | `body`   |
| className      | 自定义对话框类名                             | `string`                                      | -        |
| style          | 自定义对话框样式                             | `CSSProperties`                               | -        |

### 静态方法与 `Modal.useModal()`

支持命令式弹窗调用，均返回 `{ destroy, update }` 控制句柄，且 `onOk` 返回 `Promise` 时自动展示按钮 loading 并在 resolve 后关闭：

- `Modal.confirm(config: ModalFuncProps)`
- `Modal.info(config: ModalFuncProps)`
- `Modal.success(config: ModalFuncProps)`
- `Modal.warning(config: ModalFuncProps)`
- `Modal.error(config: ModalFuncProps)`
- `Modal.destroyAll()`：销毁全部通过静态方法打开的弹窗
- `Modal.useModal()`：返回 `[modalApi, contextHolder]`，在 React 树内渲染并继承主题与国际化上下文
