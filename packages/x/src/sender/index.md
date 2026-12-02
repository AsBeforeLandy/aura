---
title: Sender
subtitle: 对话输入框
group:
  title: 交互
  order: 402
category: Components
description: Enter 发送、Shift + Enter 换行、中文输入法组词保护；支持 `/` 斜杠命令、`@` 上下文引用胶囊与剪贴板文件粘贴。
order: 5
demo:
  cols: 1
toc: content
---

# Sender 对话输入框

## 何时使用

- AI 对话场景的输入区：Enter 提交、Shift + Enter 换行、中文输入法组词过程中不提交；
- 生成中需要「停止」按钮时（传 `loading` 与 `onCancel`）；
- Agent 场景需要 `/` 快捷命令、`@` 上下文引用胶囊或直接粘贴截图 / 文件时。

## 代码演示

### 基本用法

<code src="./demo/basic.tsx" description="Enter 提交、loading 时按钮变为「停止」、提交记录回显。">基本用法</code>

### 斜杠命令、`@` 引用与文件粘贴

输入 `/` 触发斜杠命令列表，输入 `@` 过滤并添加上下文引用胶囊（支持 `ArrowUp` / `ArrowDown` 切换、`Enter` 选中不误提交、`Escape` 关闭），粘贴图片或文件时通过 `onPasteFiles` 回调。

<code src="./demo/agent-input.tsx" description="斜杠命令面板、@ 上下文引用胶囊与剪贴板粘贴文件联动。">Agent 增强输入</code>

### 提交键位与插槽

`submitType` 切换提交键位；`header` / `footer` 插槽展示附件条与字数统计。

<code src="./demo/submit-type.tsx" description="shiftEnter 键位 + header/footer 插槽 + 字数统计。">键位与插槽</code>

### 附件组合

附件条放进 `header` 插槽即可；列表为空时传 `undefined`，避免渲染出空的插槽容器。

<code src="./demo/attachments.tsx" description="Attachments 放在 header，发送后清空输入与附件列表。">附件条</code>

## API

### SenderProps

| 参数                    | 说明                                                                                            | 类型                                      | 默认值                       |
| ----------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------- | ---------------------------- |
| value                   | 受控值                                                                                          | `string`                                  | -                            |
| defaultValue            | 非受控初值                                                                                      | `string`                                  | `''`                         |
| onChange                | 输入回调                                                                                        | `(value: string) => void`                 | -                            |
| onSubmit                | 提交回调（Enter 或点击发送；空白内容不触发）                                                    | `(content: string) => void`               | -                            |
| onCancel                | 取消回调：loading 时点击「停止」触发                                                            | `() => void`                              | -                            |
| loading                 | 生成中：按钮变为「停止」，Enter 不再提交                                                        | `boolean`                                 | `false`                      |
| placeholder             | 占位文本                                                                                        | `string`                                  | 输入消息，Enter 发送…        |
| disabled                | 禁用                                                                                            | `boolean`                                 | `false`                      |
| clearOnSubmit           | 提交后清空输入（仅非受控模式生效；非受控已选引用也会同步清空）                                  | `boolean`                                 | `true`                       |
| submitType              | 提交键位：`enter` = Enter 提交 / Shift+Enter 换行；`shiftEnter` = Shift+Enter 提交 / Enter 换行 | `'enter' \| 'shiftEnter'`                 | `'enter'`                    |
| autoSize                | textarea 行数范围（透传底层框架 autoSize）                                                      | `{ minRows?: number; maxRows?: number }`  | `{ minRows: 1, maxRows: 6 }` |
| header                  | 顶部插槽（如附件条、提示条）                                                                    | `ReactNode`                               | -                            |
| footer                  | 底部插槽（如字数统计、免责声明）                                                                | `ReactNode`                               | -                            |
| autoFocus               | 自动聚焦                                                                                        | `boolean`                                 | `false`                      |
| slashCommands           | `/` 斜杠命令列表：输入 `/` 或以 `/` 开头过滤时弹出面板                                          | `SenderSlashCommand[]`                    | -                            |
| onSelectCommand         | 选中斜杠命令回调（键盘 Enter 或点击选中，不触发 `onSubmit`）                                    | `(cmd: SenderSlashCommand) => void`       | -                            |
| mentions                | `@` 上下文引用候选项列表：输入 `@` 时弹出过滤面板                                               | `SenderMentionItem[]`                     | -                            |
| selectedMentions        | 已选上下文引用（受控模式），非空时在顶部渲染可关闭胶囊                                          | `SenderMentionItem[]`                     | -                            |
| defaultSelectedMentions | 已选上下文引用初值（非受控模式）                                                                | `SenderMentionItem[]`                     | -                            |
| onMentionsChange        | 已选上下文引用变化回调（新增或移除胶囊时触发）                                                  | `(mentions: SenderMentionItem[]) => void` | -                            |
| onSelectMention         | 选中某条 `@` 上下文引用候选项回调                                                               | `(item: SenderMentionItem) => void`       | -                            |
| onPasteFiles            | 剪贴板粘贴图片或文件回调（仅包含文件时触发）                                                    | `(files: File[]) => void`                 | -                            |

### SenderSlashCommand

| 参数        | 说明                         | 类型        | 默认值 |
| ----------- | ---------------------------- | ----------- | ------ |
| key         | 唯一标识                     | `string`    | -      |
| command     | 命令文本，如 `'/review'`     | `string`    | -      |
| label       | 展示名称                     | `ReactNode` | -      |
| description | 简要说明                     | `ReactNode` | -      |
| icon        | 前置图标                     | `ReactNode` | -      |
| disabled    | 是否禁用（键盘导航自动跳过） | `boolean`   | -      |

### SenderMentionItem

| 参数        | 说明                                      | 类型        | 默认值 |
| ----------- | ----------------------------------------- | ----------- | ------ |
| key         | 唯一标识                                  | `string`    | -      |
| label       | 展示标签（如文件名、文档名、Agent 名称）  | `string`    | -      |
| type        | 上下文分类标记（如 `'file'`、`'doc'` 等） | `string`    | -      |
| description | 简要说明                                  | `ReactNode` | -      |
| icon        | 前置图标                                  | `ReactNode` | -      |
| disabled    | 是否禁用（键盘导航自动跳过）              | `boolean`   | -      |

## 注意事项

- 不传 `slashCommands`、`mentions`、`selectedMentions`、`onPasteFiles` 等扩展属性时，DOM 结构与交互行为 100% 向后兼容。
- 邮箱地址中的 `@`（如 `user@example.com`）不会误触发引用面板；仅当 `@` 位于开头或空白字符后才呼出面板。
- 面板展开期间按 `Enter` 只会选中当前高亮项，不会误触发 `onSubmit`；按 `Escape` 可关闭当前面板。
- 常与 `loading` 联动：把 `useXChat` 的 `loading` 传给 Sender，把 `stop` 传给 `onCancel`。
