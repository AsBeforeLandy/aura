import fs from 'fs';
import path from 'path';
import { describe, it, expect } from 'vitest';
import { auraTokens, generateCSSVariables } from './tokens';

describe('auraTokens', () => {
  it('should have primary color scale 50-950', () => {
    const scales = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
    for (const i of scales) {
      expect(auraTokens.colors.primary[i]).toBeDefined();
    }
  });

  it('should have gray color scale 50-950', () => {
    const scales = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
    for (const i of scales) {
      expect(auraTokens.colors.gray[i]).toBeDefined();
    }
  });

  it('should have semantic colors', () => {
    expect(auraTokens.colors.success).toBeDefined();
    expect(auraTokens.colors.warning).toBeDefined();
    expect(auraTokens.colors.error).toBeDefined();
    expect(auraTokens.colors.info).toBeDefined();
  });

  it('should have spacing scale 1-12', () => {
    expect(auraTokens.spacing[1]).toBe(4);
    expect(auraTokens.spacing[12]).toBe(48);
  });

  it('should have radius tokens', () => {
    expect(auraTokens.radius.sm).toBe('6px');
    expect(auraTokens.radius.md).toBe('10px');
    expect(auraTokens.radius.lg).toBe('14px');
    expect(auraTokens.radius.xl).toBe('20px');
    expect(auraTokens.radius.full).toBe('9999px');
  });

  it('should have shadow tokens including glow', () => {
    expect(auraTokens.shadow.sm).toBeDefined();
    expect(auraTokens.shadow.md).toBeDefined();
    expect(auraTokens.shadow.lg).toBeDefined();
    expect(auraTokens.shadow.glow).toContain('rgba(124, 58, 237');
  });

  it('should have font size tokens', () => {
    expect(auraTokens.fontSize.xs).toBe('12px');
    expect(auraTokens.fontSize.md).toBe('14px');
  });

  it('should have duration tokens', () => {
    expect(auraTokens.duration.fast).toBe('150ms');
    expect(auraTokens.duration.normal).toBe('200ms');
    expect(auraTokens.duration.slow).toBe('300ms');
  });
});

describe('generateCSSVariables', () => {
  it('should generate --aura-prefixed CSS variable declarations', () => {
    const css = generateCSSVariables();
    expect(css).toContain('--aura-primary-50');
    expect(css).toContain('--aura-primary-950');
    expect(css).toContain('--aura-spacing-1');
    expect(css).toContain('--aura-radius-md');
    expect(css).toContain('--aura-shadow-glow');
  });

  it('should wrap in :root selector', () => {
    const css = generateCSSVariables();
    expect(css).toContain(':root');
  });

  it('should add px unit to numeric spacing and convert camelCase keys to kebab-case', () => {
    const css = generateCSSVariables();
    expect(css).toContain('--aura-spacing-1: 4px;');
    expect(css).toContain('--aura-spacing-12: 48px;');
    expect(css).toContain('--aura-font-size-xs: 12px;');
    expect(css).toContain('--aura-font-size-3xl: 24px;');
    expect(css).not.toContain('--aura-fontSize');
  });

  it('should align 100% with :root declarations in packages/design/src/theme/tokens.css', () => {
    const tokensCssPath = path.resolve(
      __dirname,
      '../../design/src/theme/tokens.css',
    );
    const tokensCss = fs.readFileSync(tokensCssPath, 'utf-8');

    // 提取 tokens.css 中所有包含 :root 选择器块的 CSS 变量定义
    const rootVars: Record<string, string> = {};
    let i = 0;
    while (i < tokensCss.length) {
      const open = tokensCss.indexOf('{', i);
      if (open === -1) break;
      const selector = tokensCss
        .slice(i, open)
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .trim();
      const close = tokensCss.indexOf('}', open);
      const body = tokensCss.slice(open + 1, close);
      const parts = selector.split(',').map((s) => s.trim());
      if (parts.includes(':root')) {
        const varRegex = /(--[\w-]+)\s*:\s*([^;]+);/g;
        let match;
        while ((match = varRegex.exec(body)) !== null) {
          rootVars[match[1]] = match[2].trim();
        }
      }
      i = close + 1;
    }

    // 解析 generateCSSVariables() 输出的每条声明并逐项比对
    const generated = generateCSSVariables();
    const genRegex = /(--[\w-]+)\s*:\s*([^;]+);/g;
    const entries: [string, string][] = [];
    let match;
    while ((match = genRegex.exec(generated)) !== null) {
      entries.push([match[1], match[2].trim()]);
    }

    expect(entries.length).toBeGreaterThan(40);
    for (const [name, value] of entries) {
      expect(rootVars[name], `${name} 应与 tokens.css :root 一致`).toBe(value);
    }
  });
});
