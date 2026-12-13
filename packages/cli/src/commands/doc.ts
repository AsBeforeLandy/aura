import {
  MISSING_ASSETS_HINT,
  findComponent,
  loadManifest,
} from '../utils/assets.js';

export interface BuildComponentDocOptions {
  /** 可选自定义离线资产目录 */
  assetsDir?: string;
  /** 仅输出基础示例代码 */
  demoOnly?: boolean;
  /** 仅输出公开 TypeScript 类型定义 */
  typesOnly?: boolean;
  /** 输出完整结构化 JSON 元数据 */
  json?: boolean;
}

/**
 * 组装指定组件（覆盖全部 10 个 Aura 包）的终端文档文本。
 * 第二个参数向后兼容直接传入 `assetsDir` 字符串或选项对象。
 */
export function buildComponentDocText(
  component: string,
  assetsDirOrOptions?: string | BuildComponentDocOptions,
): { found: boolean; text: string } {
  const options: BuildComponentDocOptions =
    typeof assetsDirOrOptions === 'string'
      ? { assetsDir: assetsDirOrOptions }
      : (assetsDirOrOptions ?? {});
  const {
    assetsDir,
    demoOnly = false,
    typesOnly = false,
    json = false,
  } = options;

  const { match, suggestions } = findComponent(component, assetsDir);
  if (!match) {
    const manifest = loadManifest(assetsDir);
    const hint =
      suggestions.length > 0
        ? `你是否在找：${suggestions.map((s) => `${s.name} (${s.package})`).join('、')}`
        : manifest
          ? `当前共收录 ${manifest.count} 个组件/模块，可尝试 Button、Modal、ProTable、Bubble、ToolCallCard、LineChart、DandelionField、Editor 等。`
          : `未找到离线元数据资产，${MISSING_ASSETS_HINT}`;
    return {
      found: false,
      text: `组件 "${component}" 不存在。\n${hint}`,
    };
  }

  if (json) {
    return {
      found: true,
      text: JSON.stringify(match, null, 2),
    };
  }

  if (demoOnly) {
    return {
      found: true,
      text: match.demo
        ? `// ${match.name} (${match.package})\n${match.demo}`
        : `组件 "${match.name}" (${match.package}) 暂无独立示例文件，可直接运行 \`aura doc ${match.name}\` 查看完整文档。`,
    };
  }

  if (typesOnly) {
    return {
      found: true,
      text: match.interfaces
        ? `// ${match.name} (${match.package}) 公开类型定义\n${match.interfaces}`
        : `组件 "${match.name}" (${match.package}) 未采集到独立公开类型声明，请查看完整文档。`,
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
export async function showDoc(
  component: string,
  options: Omit<BuildComponentDocOptions, 'assetsDir'> = {},
): Promise<void> {
  const { found, text } = buildComponentDocText(component, options);
  if (!found) {
    console.error(text);
    process.exit(1);
  }
  console.log(text);
}
