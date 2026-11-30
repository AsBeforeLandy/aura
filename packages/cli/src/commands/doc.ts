import { findComponent, loadManifest } from '../utils/assets.js';

/**
 * 组装指定组件（覆盖全部 10 个 Aura 包）的终端文档文本。
 */
export function buildComponentDocText(
  component: string,
  assetsDir?: string,
): { found: boolean; text: string } {
  const { match, suggestions } = findComponent(component, assetsDir);
  if (!match) {
    const manifest = loadManifest(assetsDir);
    const hint =
      suggestions.length > 0
        ? `你是否在找：${suggestions.map((s) => `${s.name} (${s.package})`).join('、')}`
        : manifest
          ? `当前共收录 ${manifest.count} 个组件，可尝试 Button、ProTable、Bubble、LineChart、DandelionField、Editor 等。`
          : '未找到离线元数据资产，请先执行 `pnpm -C packages/cli build`。';
    return {
      found: false,
      text: `组件 "${component}" 不存在。\n${hint}`,
    };
  }

  const parts: string[] = [
    `# ${match.name}（${match.package}）`,
    '',
    match.doc || match.summary,
  ];
  if (match.demo) {
    parts.push('', '## 基础示例', '', '```tsx', match.demo, '```');
  }
  if (match.interfaces) {
    parts.push(
      '',
      '## 公开类型定义',
      '',
      '```typescript',
      match.interfaces,
      '```',
    );
  }
  return { found: true, text: parts.join('\n') };
}

/**
 * 显示指定组件的文档信息（支持全 10 包组件，完全离线可用）。
 */
export async function showDoc(component: string): Promise<void> {
  const { found, text } = buildComponentDocText(component);
  if (!found) {
    console.error(text);
    process.exit(1);
  }
  console.log(text);
}
