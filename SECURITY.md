# 安全政策（Security Policy）

Aura 团队高度重视组件库与开发者工具链的安全性。感谢安全研究者和社区成员通过负责任的方式协助我们发现并修复潜在风险。

> **English Summary**: Please do **not** report security vulnerabilities through public GitHub Issues or Pull Requests. Report them privately via [GitHub Security Advisories](https://github.com/AsBeforeLandy/aura/security/advisories/new). We acknowledge reports within 48 hours and publish all npm packages via GitHub Actions OIDC Trusted Publishing with SLSA Provenance enabled.

---

## 一、支持的安全更新版本范围

Aura 采用按包独立语义化版本发布，目前我们为各发布包的最新 `latest` 次版本分支提供安全修复：

| 发布包                                                                                                                                     | 受支持版本 | 说明               |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ------------------ |
| `@aura-react-comp/design`、`@aura-react-comp/x`                                                                                            | `0.3.x`    | 活跃维护，优先响应 |
| `@aura-react-comp/business`、`@aura-react-comp/motion`、`@aura-react-comp/charts`、`@aura-react-comp/charts-3d`、`@aura-react-comp/editor` | `0.3.x`    | 活跃维护，优先响应 |
| `@aura-react-comp/icons`                                                                                                                   | `0.2.x`    | 活跃维护           |
| `@aura-react-comp/shared`、`@aura-react-comp/request`、`@aura-react-comp/cli`                                                              | `0.1.x`    | 活跃维护           |
| 历史旧版本                                                                                                                                 | 不再支持   | 请升级至最新版     |

---

## 二、安全漏洞私密披露流程

**请勿在公开的 GitHub Issue、Pull Request 或社区讨论区中披露尚未修复的安全漏洞。**

请通过 GitHub 官方私密通道提交报告：

- **私密上报入口**：<https://github.com/AsBeforeLandy/aura/security/advisories/new>

为帮助我们快速复现与定位，请在报告中尽量包含以下信息：

1. **受影响的包名与版本号**（如 `@aura-react-comp/x@0.3.0`）。
2. **漏洞类型与风险描述**（如 XSS、原型链污染、命令注入、依赖供应链风险等）。
3. **最小复现步骤或 PoC**（代码片段、输入载荷、复现环境信息）。
4. **潜在影响评估**及建议的修复思路（如有）。

---

## 三、响应周期（SLA）

| 阶段           | 目标响应周期                                      | 说明                                            |
| -------------- | ------------------------------------------------- | ----------------------------------------------- |
| 确认收件       | **48 小时内**                                     | 确认已收到漏洞报告并建立私密沟通                |
| 复现评估与定级 | **5 个工作日内**                                  | 核实漏洞有效性，按 CVSS 评估严重等级            |
| 修复与发布     | 高危 / 严重：**7–14 天内**<br>中低危：**30 天内** | 在私密分支完成补丁、补充回归测试并发布安全版本  |
| 协调公开披露   | 安全版本发布后                                    | 发布 GitHub Security Advisory 与 CHANGELOG 致谢 |

---

## 四、供应链安全与 npm OIDC Provenance 校验

Aura 的所有公开 npm 包均遵循严格的供应链溯源规范（发布工作流见 `.github/workflows/release.yml`）：

1. **无长寿命凭证发布（Trusted Publishing）**：日常发布完全基于 GitHub Actions OIDC 身份认证（`id-token: write`），仓库内不保留长期有效的 `NPM_TOKEN` Secret。
2. **强制签发 SLSA Provenance**：发布流程在 GitHub-hosted Runner（Node 24 / npm 11+）中强制开启 `NPM_CONFIG_PROVENANCE=true`，为每一次发布签发加密构建溯源证明，绑定到本仓库（`AsBeforeLandy/aura`）的精确 Commit 与工作流。
3. **发布前全量门禁**：发布前必须通过完整的 `pnpm verify`（含 `eslint`、`typecheck`、覆盖率测试、`size-limit` 及产物 `smoke` 校验）。

### 消费侧校验方式

开发者可在安装依赖后，使用 npm 原生命令校验已安装 Aura 包的注册表签名与 Provenance 溯源证明：

```bash
# 校验 node_modules 中全部依赖包的签名与 Provenance 溯源证明
npm audit signatures
```

同时，在 npmjs.com 任意 `@aura-react-comp/*` 包页面的 **Provenance** 区域，均可直接核验其源码仓库、触发 Commit 与 `.github/workflows/release.yml` 构建记录。

---

## 五、组件内置安全设计边界

Aura 在高风险渲染与资源加载场景默认采取保守安全策略：

- **`MarkdownContent`（`@aura-react-comp/x`）**：默认禁用原始 HTML 解析（不接入 `rehype-raw`），链接 URL 严格校验协议白名单（仅放行 `http:` / `https:` / `mailto:`），拦截 `javascript:` 等危险协议，外链默认附带 `rel="noreferrer"`。
- **`ArtifactPanel`（`@aura-react-comp/x`）**：HTML 预览视图运行在受限沙箱 `iframe` 中，隔离宿主页面上下文。
- **`Globe3D`（`@aura-react-comp/charts-3d`）**：提供 `isSafeTextureUrl` 校验外部纹理 URL 合法性。
- **`@aura-react-comp/cli`**：纯离线只读资产与受控配置文件合并（支持 `--dry-run` 预演），不向第三方服务器上传项目代码或凭证。
