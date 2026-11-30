# @aura-react-comp/cli

Aura UI 命令行工具：提供 MCP Server、Skill 安装与文档查询能力，供 AI IDE / 编辑器调用。

> 本包已完成**离线资产化改造**（构建期自动打包全 10 包元数据、Tokens、LLMs 文档与 Skills 到 `dist/assets/`），运行期不再依赖仓库源码；当前暂保留 `private: true`，待完成 npm 首次发布与 Trusted Publisher 绑定后即可对外提供 `npx @aura-react-comp/cli` 零配置体验。

## 本地使用

```bash
# 构建（编译 TypeScript 并生成 dist/assets 离线元数据）
pnpm -C packages/cli build

# 运行
node packages/cli/dist/index.js --help
node packages/cli/dist/index.js doc DandelionField
node packages/cli/dist/index.js skill --dir ~/.claude/skills
```

构建产物通过 `bin` 暴露为 `aura`：

```json
{ "bin": { "aura": "./dist/index.js" } }
```

## 能力

| 命令 / 模块  | 说明                                                                   |
| ------------ | ---------------------------------------------------------------------- |
| MCP Server   | 暴露 8 个工具与 2 个 Prompt，覆盖全部 10 个发布包（130+ 组件）         |
| `token` 工具 | 从内嵌离线 `dist/assets/tokens.css` 解析全部 `:root` 中性与主题令牌    |
| `doc`        | 查询全部 10 包任意组件的完整文档、示例与公开类型定义（支持别名与消歧） |
| `skill`      | 从内嵌离线 `dist/assets/skills/` 一键安装 Skill 到 IDE 目录            |

## 依赖

| 依赖                        | 用途           |
| --------------------------- | -------------- |
| `@modelcontextprotocol/sdk` | MCP 协议实现   |
| `commander`                 | 命令行参数解析 |
| `zod`                       | 参数校验       |

## 许可证

MIT
