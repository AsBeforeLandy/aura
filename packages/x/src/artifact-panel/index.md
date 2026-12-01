---
title: ArtifactPanel
subtitle: 内容预览面板
group:
  title: 反馈
  order: 403
category: Components
description: 对标 Claude Artifacts / OpenAI Canvas 的分屏内容预览与代码查看面板，支持代码、HTML 沙箱预览、Markdown 与自定义视图。
order: 20
demo:
  cols: 1
toc: content
---

# ArtifactPanel 内容预览面板

## 何时使用

- AI 生成较长的组件代码、文档或可运行网页片段时，把产出物承接到独立的分屏面板中预览与审查；
- 需要在「预览」与「代码」双视图间快速切换，并提供一键复制、文件下载、全屏展开与关闭能力；
- 对 HTML 产出物使用沙箱 `iframe` 隔离渲染，避免样式或脚本污染主页面。

## 代码演示

### 代码与 Markdown 预览

<code src="./demo/basic.tsx" description="展示代码高亮与 Markdown 双视图切换、复制与下载能力。">基础预览与代码</code>

### HTML 沙箱预览

<code src="./demo/html-preview.tsx" description="通过 sandbox iframe 安全隔离渲染交互式 HTML，支持全屏与关闭。">HTML 隔离预览</code>

## API

### ArtifactPanelProps

| 参数               | 说明                                                                     | 类型                                         | 默认值                 |
| ------------------ | ------------------------------------------------------------------------ | -------------------------------------------- | ---------------------- |
| title              | 面板标题                                                                 | `ReactNode`                                  | -                      |
| subtitle           | 副标题（如文件路径或版本信息）                                           | `ReactNode`                                  | -                      |
| type               | 内容类型                                                                 | `'code' \| 'html' \| 'markdown' \| 'custom'` | `'code'`               |
| language           | 代码高亮语言；默认按 `type` 推导（`html` / `markdown` / `tsx` / `text`） | `string`                                     | 按 `type` 推导         |
| content            | 源码或文本内容                                                           | `string`                                     | `''`                   |
| renderPreview      | 自定义预览渲染函数；用于 `custom` 类型或覆写默认预览区域                 | `() => ReactNode`                            | -                      |
| view               | 受控当前视图                                                             | `'preview' \| 'code'`                        | -                      |
| defaultView        | 非受控默认视图；`type="code"` 且无 `renderPreview` 时默认 `'code'`       | `'preview' \| 'code'`                        | `'preview'` / `'code'` |
| onViewChange       | 视图切换回调（受控 / 非受控均触发）                                      | `(view: ArtifactView) => void`               | -                      |
| copyable           | 是否显示复制按钮                                                         | `boolean`                                    | `true`                 |
| downloadable       | 是否显示下载按钮                                                         | `boolean`                                    | `false`                |
| filename           | 下载文件名；缺省按类型与语言推导                                         | `string`                                     | `artifact.<ext>`       |
| fullscreen         | 受控全屏态                                                               | `boolean`                                    | -                      |
| defaultFullscreen  | 非受控默认全屏态                                                         | `boolean`                                    | `false`                |
| onFullscreenChange | 全屏状态变化回调                                                         | `(next: boolean) => void`                    | -                      |
| onClose            | 关闭回调；传入时渲染关闭按钮                                             | `() => void`                                 | -                      |
| extra              | 头部操作区自定义扩展内容                                                 | `ReactNode`                                  | -                      |
| className          | 自定义类名                                                               | `string`                                     | -                      |
| style              | 自定义内联样式                                                           | `CSSProperties`                              | -                      |

## 注意事项

- `type="html"` 的预览视图使用 `<iframe sandbox="allow-scripts" srcDoc={content} />` 隔离执行，不授予 `allow-same-origin`，防止脚本读写宿主页面上下文；
- `type="markdown"` 直接复用同包 [`MarkdownContent`](/x-components/markdown-content)，`code` 视图复用同包 [`CodeHighlighter`](/x-components/code-highlighter)，零额外三方依赖；
- 全屏态支持按下 `Escape` 键快速退出全屏。
