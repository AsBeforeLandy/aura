/** 水印文字样式配置 */
export interface WatermarkFont {
  /** 文字颜色（缺省自动读取当前主题文字色并叠加低透明度） */
  color?: string;
  /**
   * 字号（像素数值或 CSS 字体大小字符串）
   * @default 14
   */
  fontSize?: number | string;
  /**
   * 字重
   * @default 'normal'
   */
  fontWeight?: 'normal' | 'light' | 'weight' | number;
  /**
   * 字体风格
   * @default 'normal'
   */
  fontStyle?: 'none' | 'normal' | 'italic' | 'oblique';
  /**
   * 字体族
   * @default 'sans-serif'
   */
  fontFamily?: string;
  /**
   * 文本对齐方式
   * @default 'center'
   */
  textAlign?: CanvasTextAlign;
}

/** 几何尺寸与平铺参数 */
export interface WatermarkMetrics {
  markWidth: number;
  markHeight: number;
  gapX: number;
  gapY: number;
  offsetLeft: number;
  offsetTop: number;
  tileWidth: number;
  tileHeight: number;
  rotate: number;
}

/** 归一化水印文字内容为非空行数组 */
export function normalizeWatermarkLines(content?: string | string[]): string[] {
  if (Array.isArray(content)) {
    return content
      .map((line) => (typeof line === 'string' ? line : ''))
      .filter((line) => line.length > 0);
  }
  if (typeof content === 'string' && content.length > 0) {
    return [content];
  }
  return [];
}

/** 解析字号数值（非法或非正值回退 14） */
export function resolveFontSize(fontSize?: number | string): number {
  if (
    typeof fontSize === 'number' &&
    Number.isFinite(fontSize) &&
    fontSize > 0
  ) {
    return fontSize;
  }
  if (typeof fontSize === 'string') {
    const parsed = parseFloat(fontSize);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return 14;
}

/** 归一化字体权重为标准 CSS font-weight */
export function resolveFontWeight(
  fontWeight?: WatermarkFont['fontWeight'],
): string | number {
  if (fontWeight === 'light') return 300;
  if (fontWeight === 'weight') return 600;
  if (typeof fontWeight === 'number' && Number.isFinite(fontWeight)) {
    return fontWeight;
  }
  return 'normal';
}

/** 归一化字体样式 */
export function resolveFontStyle(
  fontStyle?: WatermarkFont['fontStyle'],
): string {
  if (!fontStyle || fontStyle === 'none') return 'normal';
  return fontStyle;
}

/** 计算水印单元与平铺尺寸（双列错位平铺） */
export function resolveWatermarkMetrics(options: {
  width?: number;
  height?: number;
  gap?: [number, number];
  offset?: [number, number];
  rotate?: number;
}): WatermarkMetrics {
  const markWidth =
    typeof options.width === 'number' && options.width > 0
      ? options.width
      : 120;
  const markHeight =
    typeof options.height === 'number' && options.height > 0
      ? options.height
      : 64;
  const gapX =
    Array.isArray(options.gap) &&
    Number.isFinite(options.gap[0]) &&
    options.gap[0] >= 0
      ? options.gap[0]
      : 100;
  const gapY =
    Array.isArray(options.gap) &&
    Number.isFinite(options.gap[1]) &&
    options.gap[1] >= 0
      ? options.gap[1]
      : 100;
  const offsetLeft =
    Array.isArray(options.offset) && Number.isFinite(options.offset[0])
      ? options.offset[0]
      : gapX / 2;
  const offsetTop =
    Array.isArray(options.offset) && Number.isFinite(options.offset[1])
      ? options.offset[1]
      : gapY / 2;
  const rotate =
    typeof options.rotate === 'number' && Number.isFinite(options.rotate)
      ? options.rotate
      : -22;

  const cellWidth = markWidth + gapX;
  const cellHeight = markHeight + gapY;

  return {
    markWidth,
    markHeight,
    gapX,
    gapY,
    offsetLeft,
    offsetTop,
    tileWidth: cellWidth * 2,
    tileHeight: cellHeight * 2,
    rotate,
  };
}

/** XML 特殊字符转义 */
export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * 构建 SVG Data URI 水印图（用于 Canvas 不可用的无头/测试环境降级，保证可观测性与一致视觉）。
 */
export function buildWatermarkSvgDataUri(params: {
  lines: string[];
  image?: string;
  metrics: WatermarkMetrics;
  font?: WatermarkFont;
  resolvedColor: string;
  useDefaultOpacity: boolean;
}): string {
  const { lines, image, metrics, font, resolvedColor, useDefaultOpacity } =
    params;
  const { markWidth, markHeight, tileWidth, tileHeight, rotate } = metrics;
  const fontSize = resolveFontSize(font?.fontSize);
  const fontWeight = resolveFontWeight(font?.fontWeight);
  const fontStyle = resolveFontStyle(font?.fontStyle);
  const fontFamily = font?.fontFamily || 'sans-serif';
  const fillOpacity = useDefaultOpacity ? 0.15 : 1;
  const lineHeight = fontSize * 1.45;

  const centers: Array<[number, number]> = [
    [tileWidth / 4, tileHeight / 4],
    [(tileWidth * 3) / 4, (tileHeight * 3) / 4],
  ];

  const renderMark = (cx: number, cy: number): string => {
    if (image) {
      const safeHref = escapeXml(image);
      return `<g transform="translate(${cx} ${cy}) rotate(${rotate})"><image href="${safeHref}" x="${-markWidth / 2}" y="${-markHeight / 2}" width="${markWidth}" height="${markHeight}" opacity="${fillOpacity}" preserveAspectRatio="xMidYMid meet" /></g>`;
    }

    if (lines.length === 0) return '';

    const startY = -((lines.length - 1) * lineHeight) / 2;
    const textElements = lines
      .map((line, index) => {
        const y = startY + index * lineHeight;
        return `<text x="0" y="${y}" text-anchor="middle" dominant-baseline="central" fill="${escapeXml(resolvedColor)}" fill-opacity="${fillOpacity}" font-size="${fontSize}" font-weight="${fontWeight}" font-style="${fontStyle}" font-family="${escapeXml(fontFamily)}">${escapeXml(line)}</text>`;
      })
      .join('');

    return `<g transform="translate(${cx} ${cy}) rotate(${rotate})">${textElements}</g>`;
  };

  const body = centers.map(([cx, cy]) => renderMark(cx, cy)).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${tileWidth}" height="${tileHeight}" viewBox="0 0 ${tileWidth} ${tileHeight}">${body}</svg>`;
  const encoded = encodeURIComponent(svg)
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29')
    .replace(/'/g, '%27');
  return `data:image/svg+xml,${encoded}`;
}

/** 构建水印覆盖层所需的内联样式字符串（用于防篡改重建校验） */
export function buildWatermarkLayerCssText(params: {
  dataUrl: string;
  backgroundSize: number;
  zIndex: number;
  offsetLeft: number;
  offsetTop: number;
}): string {
  const { dataUrl, backgroundSize, zIndex, offsetLeft, offsetTop } = params;
  return [
    'position: absolute',
    'inset: 0',
    'width: 100%',
    'height: 100%',
    'pointer-events: none',
    'user-select: none',
    `z-index: ${zIndex}`,
    `background-image: url("${dataUrl}")`,
    'background-repeat: repeat',
    `background-size: ${backgroundSize}px`,
    `background-position: ${offsetLeft}px ${offsetTop}px`,
  ].join('; ');
}
