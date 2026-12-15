---
title: ColorPicker
subtitle: 颜色选择器
group: 表单高级
category: Components
description: 零外部依赖的颜色选择控件，内置二维饱和度/明度画板、色相与透明度滑条、HEX 输入及推荐色板。
order: 7
demo:
  cols: 2
toc: content
---

# ColorPicker 颜色选择器

用于选择或录入主题色、标签色与自定义配色方案，支持 HEX / RGB / HSB 多格式转换、可选透明度调节、推荐色板分组与表单校验集成。

```tsx | pure
import { ColorPicker } from '@aura-react-comp/design';
```

## 何时使用

- 表单或设计面板需要可视化挑选品牌主色、背景色或状态标签色时
- 需要同时支持快捷色板点选与精确 HEX 色值录入时
- 需要调节颜色透明度（Alpha 通道）或以受控模式同步主题预览时

## 代码演示

<code src="./demo/basic.tsx" description="展示默认颜色选择、三种尺寸规格、hover 触发与禁用状态。">基础用法与尺寸</code>
<code src="./demo/presets-text.tsx" description="配置推荐色板分组、展示当前色值文本并开启一键清空。">推荐色板与文本展示</code>
<code src="./demo/controlled-alpha.tsx" description="受控模式结合透明度滑条与 RGB 格式输出，实时同步预览。">受控模式与透明度</code>

## API

### ColorPickerProps

| 属性              | 说明                                                                     | 类型                                         | 默认值      |
| ----------------- | ------------------------------------------------------------------------ | -------------------------------------------- | ----------- |
| value             | 当前选中颜色（受控），支持 HEX / RGB / HSB，`null` 表示清空态            | `string \| null`                             | -           |
| defaultValue      | 默认颜色（非受控）                                                       | `string \| null`                             | `'#7c3aed'` |
| onChange          | 颜色变化回调，依次返回标准 HEX 与 CSS 颜色值                             | `(hex: string, cssColor: string) => void`    | -           |
| format            | 文本格式化输出方式                                                       | `'hex' \| 'rgb' \| 'hsb'`                    | `'hex'`     |
| showText          | 是否展示当前色值文本，支持自定义渲染函数                                 | `boolean \| ((color: string) => ReactNode)`  | `false`     |
| allowClear        | 是否允许清空当前颜色                                                     | `boolean`                                    | `false`     |
| disabled          | 是否禁用（缺省继承 `ConfigProvider` 与表单禁用态）                       | `boolean`                                    | `false`     |
| disabledAlpha     | 是否禁用透明度调节；设为 `false` 时显示 Alpha 滑条                       | `boolean`                                    | `true`      |
| presets           | 推荐色板分组列表                                                         | `ColorPickerPreset[]`                        | -           |
| size              | 控件尺寸（缺省继承 `ConfigProvider`）                                    | `'sm' \| 'md' \| 'lg'`                       | `'md'`      |
| status            | 校验状态（缺省继承 `Form.Item` 校验状态）                                | `'default' \| 'error' \| 'warning'`          | -           |
| trigger           | 弹层触发方式                                                             | `'click' \| 'hover'`                         | `'click'`   |
| open              | 弹层展开状态（受控）                                                     | `boolean`                                    | -           |
| defaultOpen       | 默认展开状态（非受控）                                                   | `boolean`                                    | `false`     |
| onOpenChange      | 弹层展开状态变化回调                                                     | `(open: boolean) => void`                    | -           |
| getPopupContainer | 自定义浮层挂载容器（缺省继承 `ConfigProvider` 或挂载到 `document.body`） | `(triggerNode?: HTMLElement) => HTMLElement` | -           |
| className         | 自定义类名                                                               | `string`                                     | -           |
| style             | 自定义样式                                                               | `CSSProperties`                              | -           |

### ColorPickerPreset

| 属性   | 说明         | 类型        | 默认值 |
| ------ | ------------ | ----------- | ------ |
| label  | 色板分组标题 | `ReactNode` | -      |
| colors | 色值数组     | `string[]`  | -      |

### 工具函数

- `parseColor(input?: string | null): ParsedColor | null`：解析 HEX / RGB / HSB 字符串为完整颜色模型。
- `formatColor(color, format?, includeAlpha?): string`：将颜色模型或合法字符串格式化为 HEX / RGB / HSB 文本。
