import { MISSING_ASSETS_HINT } from '../utils/assets.js';
import {
  getDesignTokens,
  parseDesignTokens,
  type TokenScope,
} from '../mcp/tools/token.js';

const VALID_SCOPES = new Set<TokenScope>(['all', 'design', 'x', 'motion']);

export interface ShowTokensOptions {
  /** 令牌范围：all | design | x | motion */
  scope?: string;
  /** 可选关键字过滤 */
  filter?: string;
  /** 是否输出 JSON 结构 */
  json?: boolean;
  /** 可选自定义离线资产目录 */
  assetsDir?: string;
}

/** 构造 Design Tokens 终端输出（纯函数，便于单测）。 */
export function buildTokenOutput(options: ShowTokensOptions = {}): {
  ok: boolean;
  text: string;
} {
  const rawScope = (options.scope ?? 'all').trim().toLowerCase() as TokenScope;
  if (!VALID_SCOPES.has(rawScope)) {
    return {
      ok: false,
      text: `无效的令牌范围 "${options.scope}"。可选值：all、design、x、motion。`,
    };
  }

  const parsed = parseDesignTokens({
    scope: rawScope,
    filter: options.filter,
    assetsDir: options.assetsDir,
  });

  if (parsed === null) {
    return {
      ok: false,
      text: `错误：未找到离线 tokens 资产，${MISSING_ASSETS_HINT}`,
    };
  }

  if (options.json) {
    return {
      ok: true,
      text: JSON.stringify(
        {
          scope: rawScope,
          filter: options.filter ?? null,
          count: parsed.length,
          tokens: parsed,
        },
        null,
        2,
      ),
    };
  }

  return {
    ok: parsed.length > 0,
    text: getDesignTokens({
      scope: rawScope,
      filter: options.filter,
      assetsDir: options.assetsDir,
    }),
  };
}

/** 在终端查询并打印 Aura Design Tokens。 */
export async function showTokens(
  filter?: string,
  options: Omit<ShowTokensOptions, 'filter'> = {},
): Promise<void> {
  const { ok, text } = buildTokenOutput({ ...options, filter });
  if (!ok) {
    console.error(text);
    process.exit(1);
  }
  console.log(text);
}
