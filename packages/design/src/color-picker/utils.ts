/** 颜色选择器支持的输出格式 */
export type ColorPickerFormat = 'hex' | 'rgb' | 'hsb';

/** 解析后的标准颜色模型（同时携带 RGB、HSB 与 Alpha 通道） */
export interface ParsedColor {
  /** 红通道 0~255 */
  r: number;
  /** 绿通道 0~255 */
  g: number;
  /** 蓝通道 0~255 */
  b: number;
  /** 透明度 0~1 */
  a: number;
  /** 色相 0~360 */
  h: number;
  /** 饱和度 0~100 */
  s: number;
  /** 明度 0~100 */
  v: number;
}

/** 数值钳制到指定闭区间 */
export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** 两位十六进制补零 */
function toHexByte(value: number): string {
  return Math.round(clamp(value, 0, 255))
    .toString(16)
    .padStart(2, '0');
}

/** HSB (h: 0~360, s: 0~100, v: 0~100) 转 RGB (0~255) */
export function hsbToRgb(
  h: number,
  s: number,
  v: number,
): { r: number; g: number; b: number } {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 100) / 100;
  const val = clamp(v, 0, 100) / 100;

  const c = val * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = val - c;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hue < 60) {
    r1 = c;
    g1 = x;
  } else if (hue < 120) {
    r1 = x;
    g1 = c;
  } else if (hue < 180) {
    g1 = c;
    b1 = x;
  } else if (hue < 240) {
    g1 = x;
    b1 = c;
  } else if (hue < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

/** RGB (0~255) 转 HSB (h: 0~360, s: 0~100, v: 0~100) */
export function rgbToHsb(
  r: number,
  g: number,
  b: number,
): { h: number; s: number; v: number } {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;

  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === rn) {
      h = 60 * (((gn - bn) / delta) % 6);
    } else if (max === gn) {
      h = 60 * ((bn - rn) / delta + 2);
    } else {
      h = 60 * ((rn - gn) / delta + 4);
    }
  }
  if (h < 0) h += 360;

  const s = max === 0 ? 0 : (delta / max) * 100;
  const v = max * 100;

  return {
    h: Math.round(h),
    s: Math.round(s),
    v: Math.round(v),
  };
}

/** 根据 HSB + Alpha 构造完整的 ParsedColor */
export function createColorFromHsb(
  h: number,
  s: number,
  v: number,
  a = 1,
): ParsedColor {
  const safeH = clamp(Math.round(h), 0, 360);
  const safeS = clamp(Math.round(s), 0, 100);
  const safeV = clamp(Math.round(v), 0, 100);
  const safeA = Math.round(clamp(a, 0, 1) * 100) / 100;
  const { r, g, b } = hsbToRgb(safeH, safeS, safeV);
  return { r, g, b, a: safeA, h: safeH, s: safeS, v: safeV };
}

/** 根据 RGB + Alpha 构造完整的 ParsedColor */
export function createColorFromRgb(
  r: number,
  g: number,
  b: number,
  a = 1,
): ParsedColor {
  const safeR = Math.round(clamp(r, 0, 255));
  const safeG = Math.round(clamp(g, 0, 255));
  const safeB = Math.round(clamp(b, 0, 255));
  const safeA = Math.round(clamp(a, 0, 1) * 100) / 100;
  const { h, s, v } = rgbToHsb(safeR, safeG, safeB);
  return { r: safeR, g: safeG, b: safeB, a: safeA, h, s, v };
}

/**
 * 解析颜色字符串，支持 `#RGB`、`#RGBA`、`#RRGGBB`、`#RRGGBBAA`、`rgb()`、`rgba()`、`hsb()`、`hsba()`。
 * 非法输入返回 `null`。
 */
export function parseColor(input?: string | null): ParsedColor | null {
  if (typeof input !== 'string') return null;
  const raw = input.trim();
  if (!raw) return null;

  // 1. HEX 格式（允许省略前导 #）
  const hexMatch = raw.match(
    /^#?([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/,
  );
  if (hexMatch) {
    const hex = hexMatch[1];
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1;
      return createColorFromRgb(r, g, b, a);
    }
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
    return createColorFromRgb(r, g, b, a);
  }

  // 2. rgb(...) / rgba(...)
  const rgbMatch = raw.match(
    /^rgba?\(\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)\s*(?:,\s*([+-]?\d*\.?\d+)\s*)?\)$/i,
  );
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    const a = rgbMatch[4] !== undefined ? Number(rgbMatch[4]) : 1;
    if ([r, g, b, a].some((n) => Number.isNaN(n))) return null;
    return createColorFromRgb(r, g, b, a);
  }

  // 3. hsb(...) / hsba(...)
  const hsbMatch = raw.match(
    /^hsba?\(\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)%?\s*,\s*([+-]?\d*\.?\d+)%?\s*(?:,\s*([+-]?\d*\.?\d+)\s*)?\)$/i,
  );
  if (hsbMatch) {
    const h = Number(hsbMatch[1]);
    const s = Number(hsbMatch[2]);
    const v = Number(hsbMatch[3]);
    const a = hsbMatch[4] !== undefined ? Number(hsbMatch[4]) : 1;
    if ([h, s, v, a].some((n) => Number.isNaN(n))) return null;
    return createColorFromHsb(h, s, v, a);
  }

  return null;
}

/**
 * 将 ParsedColor 或合法色值字符串格式化为指定格式字符串。
 * 非法输入返回空字符串。
 */
export function formatColor(
  color: ParsedColor | string | null | undefined,
  format: ColorPickerFormat = 'hex',
  includeAlpha = false,
): string {
  const parsed = typeof color === 'string' ? parseColor(color) : color;
  if (!parsed) return '';

  const hasAlpha = includeAlpha && parsed.a < 1;
  const alphaRounded = Math.round(clamp(parsed.a, 0, 1) * 100) / 100;

  if (format === 'rgb') {
    if (hasAlpha) {
      return `rgba(${parsed.r}, ${parsed.g}, ${parsed.b}, ${alphaRounded})`;
    }
    return `rgb(${parsed.r}, ${parsed.g}, ${parsed.b})`;
  }

  if (format === 'hsb') {
    if (hasAlpha) {
      return `hsba(${parsed.h}, ${parsed.s}%, ${parsed.v}%, ${alphaRounded})`;
    }
    return `hsb(${parsed.h}, ${parsed.s}%, ${parsed.v}%)`;
  }

  const baseHex = `#${toHexByte(parsed.r)}${toHexByte(parsed.g)}${toHexByte(parsed.b)}`;
  if (hasAlpha) {
    return `${baseHex}${toHexByte(Math.round(alphaRounded * 255))}`;
  }
  return baseHex;
}

/** 生成浏览器可直接消费的 CSS 颜色值 */
export function toCssColor(
  color: ParsedColor | null | undefined,
  includeAlpha = false,
): string {
  if (!color) return '';
  if (includeAlpha && color.a < 1) {
    return formatColor(color, 'rgb', true);
  }
  return formatColor(color, 'hex', false);
}

/** 生成 Hue 彩虹色相滑条背景渐变（用于运行时色轮，避免样式表硬编码色值） */
export function buildHueTrackGradient(): string {
  const stops = [0, 60, 120, 180, 240, 300, 360].map((deg) => {
    const { r, g, b } = hsbToRgb(deg, 100, 100);
    return `rgb(${r}, ${g}, ${b})`;
  });
  return `linear-gradient(to right, ${stops.join(', ')})`;
}

/** 生成二维饱和度/明度画板的多层背景样式 */
export function buildSaturationPanelBackground(hue: number): {
  backgroundColor: string;
  backgroundImage: string;
} {
  const { r, g, b } = hsbToRgb(hue, 100, 100);
  const pureHue = `rgb(${r}, ${g}, ${b})`;
  const blackLayer = 'linear-gradient(to top, rgb(0, 0, 0), rgba(0, 0, 0, 0))';
  const whiteLayer =
    'linear-gradient(to right, rgb(255, 255, 255), rgba(255, 255, 255, 0))';
  return {
    backgroundColor: pureHue,
    backgroundImage: `${blackLayer}, ${whiteLayer}`,
  };
}

/** 生成透明度滑条前景渐变 */
export function buildAlphaTrackGradient(color: ParsedColor): string {
  const start = `rgba(${color.r}, ${color.g}, ${color.b}, 0)`;
  const end = `rgba(${color.r}, ${color.g}, ${color.b}, 1)`;
  return `linear-gradient(to right, ${start}, ${end})`;
}
