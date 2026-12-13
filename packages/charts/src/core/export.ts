import { detectDarkMode } from '../theme';

/** 导出图片格式 */
export type ChartExportFormat = 'png' | 'jpeg' | 'svg';

/** 图表导出选项 */
export interface ExportChartOptions {
  /** 导出格式，默认 `'png'` */
  format?: ChartExportFormat;
  /** 导出倍率（用于高清屏），默认 `2` */
  pixelRatio?: number;
  /** 背景色；缺省时读取容器或当前主题背景，未设置时 png/svg 透明、jpeg 兜底实色 */
  backgroundColor?: string;
  /** JPEG 压缩质量（0~1），默认 `0.92` */
  quality?: number;
}

/** 图表下载选项 */
export interface DownloadChartOptions extends ExportChartOptions {
  /** 下载文件名（默认 `aura-chart.<format>`） */
  filename?: string;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';
const VAR_NAME_RE = /^--[\w-]+$/;
const INLINE_ATTRS = [
  'fill',
  'stroke',
  'color',
  'stop-color',
  'font-family',
  'font-size',
] as const;

function isTransparent(value: string | null | undefined): boolean {
  if (!value) return true;
  const v = value.trim().toLowerCase();
  return (
    v === '' ||
    v === 'transparent' ||
    v === 'none' ||
    v === 'rgba(0, 0, 0, 0)' ||
    v === 'rgba(0,0,0,0)'
  );
}

/** 括号平衡扫描替换 var(--name, fallback)，兼容嵌套括号如 var(--x, rgba(0, 0, 0, 0.5)) */
function replaceVarExpressions(
  input: string,
  resolver: (name: string, fallback: string | undefined, raw: string) => string,
): string {
  let out = '';
  let i = 0;
  while (i < input.length) {
    const idx = input.indexOf('var(', i);
    if (idx === -1) {
      out += input.slice(i);
      break;
    }
    out += input.slice(i, idx);
    let depth = 0;
    let end = -1;
    for (let j = idx + 3; j < input.length; j += 1) {
      const ch = input[j];
      if (ch === '(') depth += 1;
      else if (ch === ')') {
        depth -= 1;
        if (depth === 0) {
          end = j;
          break;
        }
      }
    }
    if (end === -1) {
      out += input.slice(idx);
      break;
    }
    const raw = input.slice(idx, end + 1);
    const inner = input.slice(idx + 4, end);
    let comma = -1;
    let innerDepth = 0;
    for (let j = 0; j < inner.length; j += 1) {
      const ch = inner[j];
      if (ch === '(') innerDepth += 1;
      else if (ch === ')') innerDepth -= 1;
      else if (ch === ',' && innerDepth === 0) {
        comma = j;
        break;
      }
    }
    const name = (comma === -1 ? inner : inner.slice(0, comma)).trim();
    const fallback = comma === -1 ? undefined : inner.slice(comma + 1).trim();
    out += VAR_NAME_RE.test(name) ? resolver(name, fallback, raw) : raw;
    i = end + 1;
  }
  return out;
}

/** 递归解析字符串中的 CSS 变量（var(--aura-*, fallback)） */
function resolveCssVars(value: string, el: Element, depth = 0): string {
  if (depth > 4 || !value.includes('var(') || typeof window === 'undefined') {
    return value;
  }
  const computed = window.getComputedStyle(el);
  const rootComputed =
    typeof document !== 'undefined' && document.documentElement
      ? window.getComputedStyle(document.documentElement)
      : null;

  const replaced = replaceVarExpressions(value, (name, fallback, match) => {
    const resolved =
      computed.getPropertyValue(name).trim() ||
      rootComputed?.getPropertyValue(name).trim() ||
      '';
    if (resolved) return resolved;
    return fallback !== undefined ? fallback : match;
  });
  return replaced !== value && replaced.includes('var(')
    ? resolveCssVars(replaced, el, depth + 1)
    : replaced;
}

/** 解析导出背景色 */
function resolveBackground(
  container: HTMLElement,
  explicit?: string,
  forceOpaque = false,
): string | null {
  if (explicit !== undefined) {
    if (!isTransparent(explicit)) {
      return resolveCssVars(explicit, container);
    }
    if (!forceOpaque) return null;
  } else if (typeof window !== 'undefined') {
    const style = window.getComputedStyle(container);
    if (!isTransparent(style.backgroundColor)) {
      return style.backgroundColor;
    }
    const tokenBg =
      style.getPropertyValue('--aura-bg').trim() ||
      window
        .getComputedStyle(document.documentElement)
        .getPropertyValue('--aura-bg')
        .trim();
    if (!isTransparent(tokenBg)) return tokenBg;
  }

  if (forceOpaque) {
    return detectDarkMode(container) ? '#111827' : '#ffffff';
  }
  return null;
}

/** 筛选有效视觉图层（排除无障碍隐藏数据表） */
function collectLayers(container: HTMLElement): {
  scope: HTMLElement;
  layers: (HTMLCanvasElement | SVGSVGElement)[];
} {
  const scope =
    container.querySelector<HTMLElement>('.aura-chart__plot') ?? container;
  const pick = (root: HTMLElement) =>
    Array.from(
      root.querySelectorAll<HTMLCanvasElement | SVGSVGElement>('canvas, svg'),
    ).filter((node) => !node.closest('.aura-chart__a11y'));

  let layers = pick(scope);
  if (layers.length === 0 && scope !== container) {
    layers = pick(container);
  }
  return { scope, layers };
}

function measureBox(el: Element): { width: number; height: number } {
  const rect = el.getBoundingClientRect();
  let width = rect.width;
  let height = rect.height;

  if (width <= 0 || height <= 0) {
    const attrW = Number.parseFloat(el.getAttribute('width') ?? '');
    const attrH = Number.parseFloat(el.getAttribute('height') ?? '');
    if (width <= 0 && Number.isFinite(attrW) && attrW > 0) width = attrW;
    if (height <= 0 && Number.isFinite(attrH) && attrH > 0) height = attrH;
  }

  if ((width <= 0 || height <= 0) && el instanceof HTMLCanvasElement) {
    if (width <= 0) width = el.clientWidth || el.width;
    if (height <= 0) height = el.clientHeight || el.height;
  }

  if ((width <= 0 || height <= 0) && el instanceof SVGSVGElement) {
    const vb = el
      .getAttribute('viewBox')
      ?.trim()
      .split(/[\s,]+/)
      .map(Number);
    if (vb && vb.length === 4) {
      if (width <= 0 && Number.isFinite(vb[2]) && vb[2] > 0) width = vb[2];
      if (height <= 0 && Number.isFinite(vb[3]) && vb[3] > 0) height = vb[3];
    }
  }

  return { width: Math.max(0, width), height: Math.max(0, height) };
}

/** 将单个 SVG 克隆并内联计算样式，生成独立可渲染的 SVG 文档字符串 */
function buildStandaloneSvg(
  svg: SVGSVGElement,
  container: HTMLElement,
  background: string | null,
): { markup: string; width: number; height: number } {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const { width, height } = measureBox(svg);

  clone.setAttribute('xmlns', SVG_NS);
  if (width > 0) clone.setAttribute('width', String(width));
  if (height > 0) clone.setAttribute('height', String(height));
  if (!clone.getAttribute('viewBox') && width > 0 && height > 0) {
    clone.setAttribute('viewBox', `0 0 ${width} ${height}`);
  }

  const origList: Element[] = [svg, ...Array.from(svg.querySelectorAll('*'))];
  const cloneList: Element[] = [
    clone,
    ...Array.from(clone.querySelectorAll('*')),
  ];
  const hasComputed = typeof window !== 'undefined';
  const containerStyle = hasComputed
    ? window.getComputedStyle(container)
    : null;
  let hasXlink = false;

  for (let i = 0; i < origList.length; i += 1) {
    const orig = origList[i];
    const target = cloneList[i];
    if (!target) continue;
    if (!hasXlink && target.hasAttribute('xlink:href')) {
      hasXlink = true;
    }

    const computed = hasComputed ? window.getComputedStyle(orig) : null;

    // 1. 展开显式属性中的 var(--aura-*) 与 currentColor
    for (const attr of INLINE_ATTRS) {
      const raw = target.getAttribute(attr);
      if (!raw) continue;
      if (raw.includes('var(')) {
        const resolved = resolveCssVars(raw, orig);
        const fallback = computed?.getPropertyValue(attr).trim();
        target.setAttribute(
          attr,
          resolved.includes('var(') && fallback ? fallback : resolved,
        );
      } else if (raw === 'currentColor' && computed?.color) {
        target.setAttribute(attr, computed.color);
      }
    }

    // 2. 展开行内 style 中的 var(--aura-*)
    const inlineStyle = target.getAttribute('style');
    if (inlineStyle && inlineStyle.includes('var(')) {
      target.setAttribute('style', resolveCssVars(inlineStyle, orig));
    }

    // 3. 为根节点与文本节点内联字体与文字颜色，脱离宿主样式也能独立渲染
    const tag = orig.tagName.toLowerCase();
    if (i === 0) {
      const fontFamily =
        resolveCssVars(
          computed?.fontFamily || containerStyle?.fontFamily || '',
          orig,
        ) || 'sans-serif';
      const color =
        resolveCssVars(computed?.color || containerStyle?.color || '', orig) ||
        '#111827';
      if (!target.getAttribute('font-family')) {
        target.setAttribute('font-family', fontFamily);
      }
      if (!target.getAttribute('color')) {
        target.setAttribute('color', color);
      }
    } else if (tag === 'text' || tag === 'tspan') {
      if (!target.getAttribute('font-family')) {
        const ff =
          resolveCssVars(
            computed?.fontFamily || containerStyle?.fontFamily || '',
            orig,
          ) || 'sans-serif';
        target.setAttribute('font-family', ff);
      }
      if (!target.getAttribute('font-size') && computed?.fontSize) {
        target.setAttribute('font-size', computed.fontSize);
      }
      if (!target.getAttribute('fill')) {
        const fill = computed?.fill || computed?.color || containerStyle?.color;
        if (fill) target.setAttribute('fill', fill);
      }
    }
  }

  if (hasXlink) {
    clone.setAttribute('xmlns:xlink', XLINK_NS);
  }

  // 4. 插入背景矩形（作为最底层节点）
  if (background && !isTransparent(background)) {
    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', '0');
    rect.setAttribute('y', '0');
    rect.setAttribute('width', width > 0 ? String(width) : '100%');
    rect.setAttribute('height', height > 0 ? String(height) : '100%');
    rect.setAttribute('fill', background);
    clone.insertBefore(rect, clone.firstChild);
  }

  const markup =
    typeof XMLSerializer !== 'undefined'
      ? new XMLSerializer().serializeToString(clone)
      : clone.outerHTML;
  return { markup, width, height };
}

function loadSvgImage(markup: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    let objectUrl: string | null = null;
    const cleanup = () => {
      if (objectUrl && typeof URL !== 'undefined' && URL.revokeObjectURL) {
        URL.revokeObjectURL(objectUrl);
        objectUrl = null;
      }
    };

    img.onload = () => {
      cleanup();
      resolve(img);
    };
    img.onerror = () => {
      cleanup();
      reject(new Error('SVG 图像加载失败，无法导出位图'));
    };

    if (
      typeof Blob !== 'undefined' &&
      typeof URL !== 'undefined' &&
      typeof URL.createObjectURL === 'function'
    ) {
      objectUrl = URL.createObjectURL(
        new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }),
      );
      img.src = objectUrl;
    } else {
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
    }
  });
}

function dataUrlToBlob(dataUrl: string): Blob | null {
  if (typeof Blob === 'undefined') return null;
  const comma = dataUrl.indexOf(',');
  if (comma === -1) return null;
  const header = dataUrl.slice(0, comma);
  const payload = dataUrl.slice(comma + 1);
  const mimeMatch = /data:([^;,]+)/.exec(header);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';

  if (header.includes(';base64') && typeof atob === 'function') {
    const binary = atob(payload);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  }
  return new Blob([decodeURIComponent(payload)], { type: mime });
}

/**
 * 导出图表内的主 `<svg>` 为独立 SVG 字符串。
 * 会将节点上的 `var(--aura-*)`、字体、文字颜色及背景矩形内联，确保脱离页面后独立渲染。
 */
export function exportChartSvg(
  container: HTMLElement,
  options?: ExportChartOptions,
): string {
  if (!container) {
    throw new Error('图表导出失败：未提供有效的容器元素');
  }
  const { layers } = collectLayers(container);
  const svg = layers.find(
    (node): node is SVGSVGElement => node.tagName.toLowerCase() === 'svg',
  );
  if (!svg) {
    throw new Error('图表导出失败：未在容器中找到可导出的 SVG 元素');
  }
  const background = resolveBackground(container, options?.backgroundColor);
  return buildStandaloneSvg(svg, container, background).markup;
}

/**
 * 将图表导出为 DataURL（支持 `'png' | 'jpeg' | 'svg'`）。
 * 自动识别 `<canvas>` 与 `<svg>` 内核，若同时存在多层则按 DOM 层序合成绘制。
 */
export function exportChartDataUrl(
  container: HTMLElement,
  options?: ExportChartOptions,
): Promise<string> {
  if (!container) {
    return Promise.reject(new Error('图表导出失败：未提供有效的容器元素'));
  }

  const format: ChartExportFormat = options?.format ?? 'png';
  const rawRatio = options?.pixelRatio ?? 2;
  const pixelRatio =
    typeof rawRatio === 'number' && Number.isFinite(rawRatio) && rawRatio > 0
      ? rawRatio
      : 2;
  const quality = options?.quality ?? 0.92;

  const { scope, layers } = collectLayers(container);
  if (layers.length === 0) {
    return Promise.reject(
      new Error('图表导出失败：未在容器中找到可导出的画布或 SVG 元素'),
    );
  }

  if (format === 'svg') {
    const hasSvg = layers.some((node) => node.tagName.toLowerCase() === 'svg');
    if (hasSvg) {
      try {
        const svgMarkup = exportChartSvg(container, options);
        return Promise.resolve(
          `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`,
        );
      } catch (error) {
        return Promise.reject(error);
      }
    }

    // 纯 Canvas 内核：内嵌位图到 SVG 容器中，保证导出格式一致可用
    const canvas = layers[0] as HTMLCanvasElement;
    const { width, height } = measureBox(canvas);
    const w = width || canvas.width || 300;
    const h = height || canvas.height || 150;
    const bg = resolveBackground(container, options?.backgroundColor);
    const png = canvas.toDataURL('image/png');
    const bgRect = bg
      ? `<rect x="0" y="0" width="${w}" height="${h}" fill="${bg}"/>`
      : '';
    const wrapped = `<svg xmlns="${SVG_NS}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bgRect}<image href="${png}" width="${w}" height="${h}"/></svg>`;
    return Promise.resolve(
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(wrapped)}`,
    );
  }

  const scopeRect = scope.getBoundingClientRect();
  const baseSize =
    scopeRect.width > 0 && scopeRect.height > 0
      ? { width: scopeRect.width, height: scopeRect.height }
      : measureBox(layers[0]);

  if (baseSize.width <= 0 || baseSize.height <= 0) {
    return Promise.reject(new Error('图表导出失败：目标图表尺寸为 0'));
  }

  const offscreen = document.createElement('canvas');
  offscreen.width = Math.max(1, Math.round(baseSize.width * pixelRatio));
  offscreen.height = Math.max(1, Math.round(baseSize.height * pixelRatio));

  const ctx = offscreen.getContext('2d');
  if (!ctx) {
    return Promise.reject(
      new Error('图表导出失败：当前环境不支持 Canvas 2D 渲染上下文'),
    );
  }

  ctx.scale(pixelRatio, pixelRatio);

  const bg = resolveBackground(
    container,
    options?.backgroundColor,
    format === 'jpeg',
  );
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, baseSize.width, baseSize.height);
  }

  // 按 DOM 顺序逐层合成绘制，兼容纯 Canvas、纯 SVG 及 Canvas + SVG 覆盖层
  let chain = Promise.resolve();
  for (const layer of layers) {
    chain = chain.then(() => {
      const layerRect = layer.getBoundingClientRect();
      const layerBox = measureBox(layer);
      const drawW = layerBox.width || baseSize.width;
      const drawH = layerBox.height || baseSize.height;
      const offsetX =
        scopeRect.width > 0 && layerRect.width > 0
          ? layerRect.left - scopeRect.left
          : 0;
      const offsetY =
        scopeRect.height > 0 && layerRect.height > 0
          ? layerRect.top - scopeRect.top
          : 0;

      if (layer.tagName.toLowerCase() === 'canvas') {
        ctx.drawImage(
          layer as HTMLCanvasElement,
          offsetX,
          offsetY,
          drawW,
          drawH,
        );
        return undefined;
      }

      const { markup } = buildStandaloneSvg(
        layer as SVGSVGElement,
        container,
        null,
      );
      return loadSvgImage(markup).then((img) => {
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      });
    });
  }

  const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
  return chain.then(() =>
    offscreen.toDataURL(mime, format === 'jpeg' ? quality : undefined),
  );
}

/**
 * 导出并触发浏览器下载图表文件。
 * 默认文件名 `aura-chart.<format>`，下载触发后安全释放 ObjectURL。
 */
export function downloadChart(
  container: HTMLElement,
  options?: DownloadChartOptions,
): Promise<string> {
  const format: ChartExportFormat = options?.format ?? 'png';
  const rawName = options?.filename?.trim() || `aura-chart.${format}`;
  const extRe = /\.(png|jpe?g|svg)$/i;
  const filename = extRe.test(rawName) ? rawName : `${rawName}.${format}`;

  return exportChartDataUrl(container, options).then((dataUrl) => {
    if (typeof document === 'undefined') return dataUrl;

    let objectUrl: string | null = null;
    const blob = dataUrlToBlob(dataUrl);
    if (
      blob &&
      typeof URL !== 'undefined' &&
      typeof URL.createObjectURL === 'function'
    ) {
      objectUrl = URL.createObjectURL(blob);
    }

    const link = document.createElement('a');
    link.href = objectUrl ?? dataUrl;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    try {
      link.click();
    } finally {
      document.body.removeChild(link);
      if (
        objectUrl &&
        typeof URL !== 'undefined' &&
        typeof URL.revokeObjectURL === 'function'
      ) {
        const urlToRevoke = objectUrl;
        setTimeout(() => {
          if (
            typeof URL !== 'undefined' &&
            typeof URL.revokeObjectURL === 'function'
          ) {
            URL.revokeObjectURL(urlToRevoke);
          }
        }, 1000);
      }
    }
    return dataUrl;
  });
}
