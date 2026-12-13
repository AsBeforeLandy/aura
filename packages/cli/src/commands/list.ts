import {
  MISSING_ASSETS_HINT,
  formatComponentList,
  loadManifest,
} from '../utils/assets.js';

export interface ListComponentsOptions {
  /** 可选按包名过滤（如 design / x / charts-3d） */
  packageFilter?: string;
  /** 是否以 JSON 格式输出结构化清单 */
  json?: boolean;
  /** 可选自定义离线资产目录 */
  assetsDir?: string;
}

/** 构造组件清单终端输出（纯函数，便于单测）。 */
export function buildComponentListOutput(options: ListComponentsOptions = {}): {
  ok: boolean;
  text: string;
} {
  const { packageFilter, json = false, assetsDir } = options;
  const manifest = loadManifest(assetsDir);
  if (!manifest) {
    return {
      ok: false,
      text: `未找到离线组件清单，${MISSING_ASSETS_HINT}`,
    };
  }

  const normalizedFilter = packageFilter
    ?.trim()
    .toLowerCase()
    .replace(/^@aura-react-comp\//, '');

  const filtered =
    normalizedFilter && normalizedFilter !== 'all'
      ? manifest.components.filter(
          (c) =>
            c.category.toLowerCase() === normalizedFilter ||
            c.package.toLowerCase() === normalizedFilter,
        )
      : manifest.components;

  if (filtered.length === 0) {
    const categories = [...new Set(manifest.components.map((c) => c.category))];
    return {
      ok: false,
      text: `未找到包 "${packageFilter}" 下的组件。可用包名：${categories.join(', ')}`,
    };
  }

  if (json) {
    return {
      ok: true,
      text: JSON.stringify(
        {
          count: filtered.length,
          packages: manifest.packages,
          components: filtered.map((c) => ({
            name: c.name,
            slug: c.slug,
            package: c.package,
            category: c.category,
            summary: c.summary,
          })),
        },
        null,
        2,
      ),
    };
  }

  return {
    ok: true,
    text: formatComponentList(manifest, packageFilter),
  };
}

/** 列出全部 10 个 Aura 发布包或指定包的组件索引。 */
export async function listComponents(
  options: ListComponentsOptions = {},
): Promise<void> {
  const { ok, text } = buildComponentListOutput(options);
  if (!ok) {
    console.error(text);
    process.exit(1);
  }
  console.log(text);
}
