---
title: VoiceInput
subtitle: 语音输入
group:
  title: 交互
  order: 402
category: Components
description: 基于浏览器原生 Web Speech API 的语音输入组件：零第三方依赖、纯 CSS 令牌驱动声波动画、实时转写预览、超时保护与 SSR / 不支持环境优雅降级。
order: 6
demo:
  cols: 1
toc: content
---

# VoiceInput 语音输入

## 何时使用

- 在 AI 对话输入框旁为用户提供语音提问入口，零额外依赖直接复用浏览器原生 `SpeechRecognition` / `webkitSpeechRecognition` 能力；
- 需要在录音期间呈现轻量的声波视觉反馈与实时中间转写文本（Interim Results），并在结束或超时后自动落入最终文本；
- 需要兼容 SSR 与不支持语音识别的浏览器环境，自动禁用并给出清晰降级提示。

## 代码演示

### 基础语音输入与实时转写

<code src="./demo/basic.tsx" description="展示不同尺寸与开启实时转写预览的语音输入交互，支持展示当前状态与最终识别结果。">基础用法</code>

### 无缝嵌入 Sender 对话输入框

<code src="./demo/with-sender.tsx" description="将 VoiceInput 放入 Sender 底部操作栏，实时同步语音转写内容并支持直接发送对话。">搭配 Sender 使用</code>

## API

### VoiceInputProps

| 参数           | 说明                                       | 类型                                       | 默认值                       |
| -------------- | ------------------------------------------ | ------------------------------------------ | ---------------------------- |
| lang           | 语音识别语言（BCP-47 标签）                | `string`                                   | `'zh-CN'`                    |
| continuous     | 是否持续识别直到手动停止                   | `boolean`                                  | `false`                      |
| interimResults | 是否开启实时中间转写回调                   | `boolean`                                  | `true`                       |
| disabled       | 是否禁用按钮                               | `boolean`                                  | `false`                      |
| size           | 按钮尺寸                                   | `'sm' \| 'md' \| 'lg'`                     | `'md'`                       |
| showWaveform   | 录音监听中是否展示声波动画（响应减弱动效） | `boolean`                                  | `true`                       |
| showTranscript | 是否在组件旁实时展示转写预览条             | `boolean`                                  | `false`                      |
| maxDurationMs  | 最长单次录音时长（ms），超时自动停止并回调 | `number`                                   | -                            |
| unsupportedTip | 不支持环境下的降级提示文案                 | `string`                                   | `'当前浏览器不支持语音输入'` |
| onTranscript   | 实时转写回调                               | `(text: string, isFinal: boolean) => void` | -                            |
| onFinish       | 识别结束后的最终文本回调                   | `(finalText: string) => void`              | -                            |
| onStatusChange | 状态流转回调                               | `(status: VoiceInputStatus) => void`       | -                            |
| onError        | 识别失败回调                               | `(error: string) => void`                  | -                            |
| className      | 自定义类名                                 | `string`                                   | -                            |
| style          | 自定义内联样式                             | `CSSProperties`                            | -                            |

### 辅助函数

- `isSpeechRecognitionSupported(): boolean`：纯环境能力检测函数（SSR 安全，Node 环境返回 `false`）。
