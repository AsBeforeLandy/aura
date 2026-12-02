# @aura-react-comp/skill

Aura UI 的 AI Agent Skill 提示词资产（覆盖全部 10 个发布包、双轴主题与 i18n 规范）。

> **这不是代码包。** 本目录不产出构建产物，仅包含交付给 AI Agent 的 Markdown 提示词源文件，因此标记 `private: true`，不参与单独发布；构建 `@aura-react-comp/cli` 时会自动打包进 `packages/cli/dist/assets/skills/`，由 `aura skill` / `aura init` 按 **Agent Skills 开放标准（`<skill-name>/SKILL.md`）** 一键分发。

## 源文件与安装形态

```
# 仓库源文件
skills/
├── best-practices.md      → 安装为 aura-best-practices/SKILL.md
├── component-guide.md     → 安装为 aura-component-guide/SKILL.md
├── page-generator.md      → 安装为 aura-page-generator/SKILL.md
└── theme-customize.md     → 安装为 aura-theme-customize/SKILL.md
```

## 安装到主流 AI Agent 工具

支持 **Claude Code、Codex、Antigravity、WorkBuddy、ZCode、Qoder、Trae（别名 `trea`）、Cursor、Windsurf** 与通用 **`.agents/skills`** 标准：

```bash
# 查看内置 Skills 与全部 10 大工具路径映射
npx -y @aura-react-comp/cli skill --list

# 安装到通用项目标准目录 (./.agents/skills/<name>/SKILL.md)
npx -y @aura-react-comp/cli skill

# 一次安装到多个工具的项目目录（加 -g 安装到全局目录）
npx -y @aura-react-comp/cli skill --tool claude,codex,antigravity,workbuddy,zcode,qoder,trae

# 一键初始化 Skills + MCP 配置 + AGENTS.md
npx -y @aura-react-comp/cli init --tool claude,codex,antigravity,workbuddy,zcode,qoder,trae
```

## 维护约定

- 文件名使用 kebab-case，顶部 frontmatter 必须声明唯一的 `name`（用作 `<name>/SKILL.md` 子目录名）与 `description`。
- 组件 API 或主题令牌变更时需同步更新 `skills/` 并重新执行 `pnpm -C packages/cli build` 刷新离线资产。

## 许可证

MIT
