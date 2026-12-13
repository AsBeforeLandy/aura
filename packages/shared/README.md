# @aura-react-comp/shared

Aura 组件库的共享工具层：框架无关的纯函数、设计令牌与类名工具。

## 安装

```bash
pnpm add @aura-react-comp/shared
```

## 使用

```ts
import { classNames, prefixCls, auraTokens } from '@aura-react-comp/shared';

classNames('aura-btn', isActive && 'aura-btn-active'); // 'aura-btn aura-btn-active'
prefixCls('button'); // 'aura-button'
auraTokens.colors.primary[700]; // '#7c3aed'
```

## 导出内容

| 导出                                           | 说明                                                                                                                       |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `classNames(...args)`                          | 条件类名拼接，自动过滤 `false` / `null` / `undefined`                                                                      |
| `prefixCls(name)`                              | 生成 `aura-` 前缀类名，统一命名空间                                                                                        |
| `debounce(fn, delay)`                          | 泛型防抖函数（保留原参数类型，返回函数附带 `.cancel()` 取消方法）                                                          |
| `throttle(fn, interval)`                       | 泛型节流函数（保留原参数类型）                                                                                             |
| `isEmpty(value)`                               | 空值判定，支持 `null` / `undefined` / 空字符串 / 空数组 / 空 `Map` & `Set` / 空普通对象（`Date` 与 `RegExp` 返回 `false`） |
| `auraTokens`                                   | 设计令牌（颜色 / 间距 / 圆角 / 阴影 / 字号 / 时长 / 缓动），与 CSS 变量同源                                                |
| `generateCSSVariables()`                       | 将 `auraTokens` 序列化为 `:root` CSS Variables（与 `@aura-react-comp/design/tokens.css` 完全对齐）                         |
| `antdTokenOverrides(colorPrimary?, semantic?)` | 将 Aura 令牌映射为企业级 UI 框架主题覆盖对象（纯数据，零框架运行时依赖）                                                   |
| `readRuntimeAuraColors()`                      | 运行期从 `document.documentElement` 读取当前双轴主题色板颜色（SSR 自动回退静态令牌）                                       |

同时导出对应 TypeScript 类型：`DebouncedFunction`、`AuraTokens`、`AuraSemanticColors`、`AuraAntdTokenOverrides`、`RuntimeAuraColors`。

## 说明

- 无 React 依赖，可在任意框架或 Node 环境中使用。
- 可被 tree-shaking（`sideEffects: false`），只引入用到的成员即可。

## 许可证

MIT
