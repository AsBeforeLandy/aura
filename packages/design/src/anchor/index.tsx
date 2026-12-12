import React, {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { useLocale } from '../locale';
import {
  computeScrollTargetTop,
  extractAnchorId,
  flattenAnchorLinks,
  getRelativeOffsetTop,
  isWindowContainer,
  resolveActiveAnchor,
  type AnchorDirection,
  type AnchorLinkItemProps,
  type AnchorSectionMetric,
} from './utils';
import './index.less';

export type { AnchorDirection, AnchorLinkItemProps };

export interface AnchorProps {
  /** 锚点目录数据项，支持通过 `children` 嵌套多级目录 */
  items?: AnchorLinkItemProps[];
  /** 锚点导航方向
   *  @default 'vertical'
   */
  direction?: AnchorDirection;
  /** 是否开启粘性吸顶定位
   *  @default true
   */
  affix?: boolean;
  /** 吸顶时距离容器顶部的偏移量（px）
   *  @default 0
   */
  offsetTop?: number;
  /** 锚点区域边界容差（px），用于滚动高亮判定
   *  @default 5
   */
  bounds?: number;
  /** 滚动定位与高亮判定的目标偏移量（px），缺省回退至 `offsetTop` */
  targetOffset?: number;
  /** 指定监听滚动的容器，默认监听 `window` */
  getContainer?: () => HTMLElement | Window;
  /** 自定义当前高亮的锚点 href */
  getCurrentAnchor?: (activeLink: string) => string;
  /** 点击页内锚点时是否使用 `history.replaceState` 替换当前历史记录
   *  @default false
   */
  replace?: boolean;
  /** 当前高亮锚点变化时触发的回调 */
  onChange?: (currentActiveLink: string) => void;
  /** 点击任意锚点链接时触发的回调 */
  onClick?: (
    e: React.MouseEvent<HTMLElement>,
    link: { title: React.ReactNode; href: string },
  ) => void;
  /** 自定义根容器类名 */
  className?: string;
  /** 自定义根容器样式 */
  style?: React.CSSProperties;
}

/** 锚点导航组件，支持多级目录、滚动按帧联动高亮与平滑定位 */
export const Anchor = forwardRef<HTMLElement, AnchorProps>(
  (
    {
      items = [],
      direction = 'vertical',
      affix = true,
      offsetTop = 0,
      bounds = 5,
      targetOffset,
      getContainer,
      getCurrentAnchor,
      replace = false,
      onChange,
      onClick,
      className,
      style,
    },
    ref,
  ) => {
    const locale = useLocale();
    const [activeLink, setActiveLink] = useState<string>('');
    const activeLinkRef = useRef<string>('');
    const rafRef = useRef<number | null>(null);
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;
    const getCurrentAnchorRef = useRef(getCurrentAnchor);
    getCurrentAnchorRef.current = getCurrentAnchor;

    const resolvedTargetOffset =
      targetOffset !== undefined ? targetOffset : offsetTop;

    const flatLinks = useMemo(() => flattenAnchorLinks(items), [items]);

    const resolveContainer = useCallback((): HTMLElement | Window | null => {
      if (typeof window === 'undefined') return null;
      if (typeof getContainer === 'function') {
        return getContainer() ?? window;
      }
      return window;
    }, [getContainer]);

    const setCurrentActiveLink = useCallback((nextRawLink: string) => {
      const nextLink = getCurrentAnchorRef.current
        ? getCurrentAnchorRef.current(nextRawLink)
        : nextRawLink;
      if (nextLink !== activeLinkRef.current) {
        activeLinkRef.current = nextLink;
        setActiveLink(nextLink);
        onChangeRef.current?.(nextLink);
      }
    }, []);

    const syncActiveAnchor = useCallback(() => {
      if (typeof document === 'undefined') return;
      const container = resolveContainer();
      if (!container) return;

      const sections: AnchorSectionMetric[] = [];
      for (const href of flatLinks) {
        const targetId = extractAnchorId(href);
        if (!targetId) continue;
        const targetEl = document.getElementById(targetId);
        if (!targetEl) continue;
        sections.push({
          href,
          top: getRelativeOffsetTop(targetEl, container),
        });
      }

      const nextActive = resolveActiveAnchor(
        sections,
        resolvedTargetOffset,
        bounds,
      );
      setCurrentActiveLink(nextActive);
    }, [
      flatLinks,
      resolveContainer,
      resolvedTargetOffset,
      bounds,
      setCurrentActiveLink,
    ]);

    // 滚动与窗口尺寸变化监听（使用 requestAnimationFrame 按帧合并）
    useEffect(() => {
      if (typeof window === 'undefined') return undefined;
      const container = resolveContainer();
      if (!container) return undefined;

      syncActiveAnchor();

      const scheduleSync = () => {
        if (rafRef.current !== null) return;
        let called = false;
        const id = window.requestAnimationFrame(() => {
          called = true;
          rafRef.current = null;
          syncActiveAnchor();
        });
        if (!called) {
          rafRef.current = id;
        }
      };

      container.addEventListener('scroll', scheduleSync, { passive: true });
      window.addEventListener('resize', scheduleSync, { passive: true });

      return () => {
        container.removeEventListener('scroll', scheduleSync);
        window.removeEventListener('resize', scheduleSync);
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }, [resolveContainer, syncActiveAnchor]);

    const handleLinkClick = useCallback(
      (e: React.MouseEvent<HTMLAnchorElement>, item: AnchorLinkItemProps) => {
        onClick?.(e, { title: item.title, href: item.href });
        if (e.defaultPrevented) return;

        const targetId = extractAnchorId(item.href);
        if (!targetId || typeof document === 'undefined') return;

        e.preventDefault();
        const container = resolveContainer();
        const targetEl = document.getElementById(targetId);

        if (container && targetEl) {
          const nextTop = computeScrollTargetTop(
            targetEl,
            container,
            resolvedTargetOffset,
          );
          if (isWindowContainer(container)) {
            if (typeof container.scrollTo === 'function') {
              container.scrollTo({ top: nextTop, behavior: 'smooth' });
            }
          } else if (typeof container.scrollTo === 'function') {
            container.scrollTo({ top: nextTop, behavior: 'smooth' });
          } else {
            container.scrollTop = nextTop;
          }
        }

        // 更新浏览器 hash（在受限环境如 srcdoc/file 协议中安全降级）
        if (typeof window !== 'undefined' && window.history) {
          try {
            if (replace) {
              window.history.replaceState(null, '', item.href);
            } else {
              window.history.pushState(null, '', item.href);
            }
          } catch {
            // 忽略沙箱或跨域环境下的 history API 异常
          }
        }

        setCurrentActiveLink(item.href);
      },
      [
        onClick,
        resolveContainer,
        resolvedTargetOffset,
        replace,
        setCurrentActiveLink,
      ],
    );

    const effectiveActiveLink = getCurrentAnchor
      ? getCurrentAnchor(activeLink)
      : activeLink;

    const renderItems = (
      list: AnchorLinkItemProps[],
      depth = 0,
    ): React.ReactNode => {
      if (!Array.isArray(list) || list.length === 0) return null;

      return list.map((item) => {
        if (!item || typeof item !== 'object') return null;
        const isActive =
          Boolean(effectiveActiveLink) && item.href === effectiveActiveLink;
        const hasChildren =
          direction === 'vertical' &&
          Array.isArray(item.children) &&
          item.children.length > 0;

        return (
          <div
            key={item.key}
            className={classNames(
              prefixCls('anchor-link'),
              isActive && prefixCls('anchor-link-active'),
              item.className,
            )}
          >
            <a
              href={item.href}
              target={item.target}
              aria-current={isActive ? 'location' : undefined}
              className={prefixCls('anchor-link-title')}
              style={
                direction === 'vertical' && depth > 0
                  ? { paddingLeft: 12 + depth * 14 }
                  : undefined
              }
              title={typeof item.title === 'string' ? item.title : undefined}
              onClick={(e) => handleLinkClick(e, item)}
            >
              {isActive && (
                <span
                  className={prefixCls('anchor-ink-active')}
                  aria-hidden="true"
                />
              )}
              <span className={prefixCls('anchor-link-text')}>
                {item.title}
              </span>
            </a>
            {hasChildren && (
              <div className={prefixCls('anchor-link-children')}>
                {renderItems(item.children!, depth + 1)}
              </div>
            )}
          </div>
        );
      });
    };

    const rootCls = classNames(
      prefixCls('anchor'),
      prefixCls(`anchor-${direction}`),
      affix && prefixCls('anchor-affix'),
      className,
    );

    const mergedStyle: React.CSSProperties | undefined = affix
      ? { top: offsetTop, ...style }
      : style;

    const navAriaLabel =
      locale.locale === 'en-US' ? 'Anchor navigation' : '页内锚点导航';

    return (
      <nav
        ref={ref}
        aria-label={navAriaLabel}
        className={rootCls}
        style={mergedStyle}
      >
        <div className={prefixCls('anchor-list')}>{renderItems(items)}</div>
      </nav>
    );
  },
);

Anchor.displayName = 'Anchor';
