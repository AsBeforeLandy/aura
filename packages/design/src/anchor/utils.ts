import type { Key, ReactNode } from 'react';

/** 锚点排列方向 */
export type AnchorDirection = 'vertical' | 'horizontal';

/** 锚点单个链接项配置 */
export interface AnchorLinkItemProps {
  /** 唯一标识键 */
  key: Key;
  /** 锚点链接地址（如 `#section-1`） */
  href: string;
  /** 链接展示标题 */
  title: ReactNode;
  /** 链接打开方式（与原生 `<a>` 的 `target` 一致） */
  target?: string;
  /** 子级嵌套锚点列表（竖排模式下呈现层级缩进） */
  children?: AnchorLinkItemProps[];
  /** 自定义该链接项类名 */
  className?: string;
}

/** 参与高亮计算的单个段落位置快照 */
export interface AnchorSectionMetric {
  /** 锚点 href */
  href: string;
  /** 目标元素相对容器可视顶部的距离（px） */
  top: number;
}

/** 递归扁平化所有锚点链接 href（深度优先） */
export function flattenAnchorLinks(
  items: AnchorLinkItemProps[] = [],
): string[] {
  const result: string[] = [];
  if (!Array.isArray(items)) return result;

  const walk = (list: AnchorLinkItemProps[]) => {
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      if (typeof item.href === 'string' && item.href) {
        result.push(item.href);
      }
      if (Array.isArray(item.children) && item.children.length > 0) {
        walk(item.children);
      }
    }
  };

  walk(items);
  return result;
}

/** 从 href 中解析 `#id` 片段，非页内锚点返回 null */
export function extractAnchorId(href: string): string | null {
  if (typeof href !== 'string') return null;
  const hashIndex = href.indexOf('#');
  if (hashIndex === -1) return null;
  const rawId = href.slice(hashIndex + 1).trim();
  if (!rawId) return null;
  try {
    return decodeURIComponent(rawId);
  } catch {
    return rawId;
  }
}

/** 判断容器是否为 Window 对象 */
export function isWindowContainer(
  container: HTMLElement | Window,
): container is Window {
  return (
    typeof window !== 'undefined' &&
    (container === window || 'scrollY' in container)
  );
}

/** 计算目标元素相对滚动容器可视顶部的距离 */
export function getRelativeOffsetTop(
  target: HTMLElement,
  container: HTMLElement | Window,
): number {
  const targetRect = target.getBoundingClientRect();
  if (isWindowContainer(container)) {
    return targetRect.top;
  }
  const containerRect = container.getBoundingClientRect();
  return targetRect.top - containerRect.top;
}

/** 计算点击锚点后容器应滚动到的目标 scrollTop */
export function computeScrollTargetTop(
  target: HTMLElement,
  container: HTMLElement | Window,
  targetOffset = 0,
): number {
  const relativeTop = getRelativeOffsetTop(target, container);
  const currentScrollTop = isWindowContainer(container)
    ? window.scrollY ||
      document.documentElement.scrollTop ||
      document.body.scrollTop ||
      0
    : container.scrollTop;

  return Math.max(0, Math.round(currentScrollTop + relativeTop - targetOffset));
}

/**
 * 根据各锚点目标相对容器顶部的位置与阈值，选择当前应高亮的锚点 href：
 * 选出所有已到达阈值（`top <= offset + bounds`）的段落中 `top` 最大（离顶部最近）的一项。
 */
export function resolveActiveAnchor(
  sections: AnchorSectionMetric[],
  offset = 0,
  bounds = 5,
): string {
  const threshold = offset + bounds;
  let active: AnchorSectionMetric | null = null;

  for (const section of sections) {
    if (section.top <= threshold) {
      if (!active || section.top > active.top) {
        active = section;
      }
    }
  }

  return active ? active.href : '';
}
