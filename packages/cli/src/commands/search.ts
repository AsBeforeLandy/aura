import { formatSearchResults, searchComponents } from '../mcp/tools/search.js';

export interface SearchCommandOptions {
  packageFilter?: string;
  limit?: number;
  json?: boolean;
  assetsDir?: string;
}

/** 构造 `aura search` 终端输出（纯函数，便于单测）。 */
export function buildSearchOutput(
  query: string,
  options: SearchCommandOptions = {},
): { ok: boolean; text: string } {
  const hits = searchComponents(query, {
    packageFilter: options.packageFilter,
    limit: options.limit,
    assetsDir: options.assetsDir,
  });

  if (options.json) {
    return {
      ok: hits.length > 0,
      text: JSON.stringify(
        {
          query,
          package: options.packageFilter ?? null,
          count: hits.length,
          results: hits.map((h) => ({
            name: h.component.name,
            slug: h.component.slug,
            package: h.component.package,
            summary: h.component.summary,
            score: h.score,
            matchedIn: h.matchedIn,
          })),
        },
        null,
        2,
      ),
    };
  }

  return {
    ok: hits.length > 0,
    text: formatSearchResults(query, {
      packageFilter: options.packageFilter,
      limit: options.limit,
      assetsDir: options.assetsDir,
    }),
  };
}

/** 在终端按意图关键词跨全 10 包检索 Aura 组件。 */
export async function runSearch(
  query: string,
  options: Omit<SearchCommandOptions, 'assetsDir'> = {},
): Promise<void> {
  const { ok, text } = buildSearchOutput(query, options);
  if (!ok) {
    console.error(text);
    process.exit(1);
  }
  console.log(text);
}
