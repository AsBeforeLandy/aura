import React, {
  forwardRef,
  useState,
  useCallback,
  useEffect,
  useContext,
  useMemo,
  useId,
  createContext,
  HTMLAttributes,
} from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { ChevronLeft } from '@aura-react-comp/icons';
import { useLocale } from '../locale';
import './index.less';

/* ===== 内部 Sider 自动探测上下文 ===== */

interface LayoutContextValue {
  addSider: (id: string) => void;
  removeSider: (id: string) => void;
}

const LayoutContext = createContext<LayoutContextValue | null>(null);

/** 响应式断点像素映射 */
export type LayoutBreakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';

const BREAKPOINT_MAP: Record<LayoutBreakpoint, number> = {
  xs: 480,
  sm: 576,
  md: 768,
  lg: 992,
  xl: 1200,
  xxl: 1600,
};

/* ===== LayoutHeader ===== */

export type LayoutHeaderProps = HTMLAttributes<HTMLElement>;

const LayoutHeader = forwardRef<HTMLElement, LayoutHeaderProps>(
  ({ className, style, children, role = 'banner', ...rest }, ref) => {
    const cls = classNames(prefixCls('layout-header'), className);
    return (
      <header ref={ref} className={cls} style={style} role={role} {...rest}>
        {children}
      </header>
    );
  },
);

LayoutHeader.displayName = 'Layout.Header';

/* ===== LayoutBody / LayoutContent ===== */

export type LayoutBodyProps = HTMLAttributes<HTMLElement>;

const LayoutBody = forwardRef<HTMLElement, LayoutBodyProps>(
  ({ className, style, children, role = 'main', ...rest }, ref) => {
    const cls = classNames(prefixCls('layout-body'), className);
    return (
      <main ref={ref} className={cls} style={style} role={role} {...rest}>
        {children}
      </main>
    );
  },
);

LayoutBody.displayName = 'Layout.Body';

/* ===== LayoutSider ===== */

export interface LayoutSiderProps extends HTMLAttributes<HTMLElement> {
  /** 侧边栏宽度
   *  @default 200
   */
  width?: number;
  /** 折叠后宽度（支持 0）
   *  @default 64
   */
  collapsedWidth?: number;
  /** 是否可折叠 */
  collapsible?: boolean;
  /** 当前是否收起（受控） */
  collapsed?: boolean;
  /** 默认是否收起（非受控）
   *  @default false
   */
  defaultCollapsed?: boolean;
  /** 收起状态变化回调 */
  onCollapse?: (
    collapsed: boolean,
    type: 'clickTrigger' | 'responsive',
  ) => void;
  /** 触发响应式布局的断点 */
  breakpoint?: LayoutBreakpoint;
  /** 触发响应式断点时的回调 */
  onBreakpoint?: (broken: boolean) => void;
  /** 自定义触发器内容；传 null 隐藏内置触发器 */
  trigger?: React.ReactNode | null;
}

const LayoutSider = forwardRef<HTMLElement, LayoutSiderProps>(
  (
    {
      width = 200,
      collapsedWidth = 64,
      collapsible = false,
      collapsed: controlledCollapsed,
      defaultCollapsed = false,
      onCollapse,
      breakpoint,
      onBreakpoint,
      trigger,
      className,
      style,
      children,
      role = 'complementary',
      'aria-label': ariaLabel,
      ...rest
    },
    ref,
  ) => {
    const locale = useLocale();
    const layoutCtx = useContext(LayoutContext);
    const siderId = useId();
    const [internalCollapsed, setInternalCollapsed] =
      useState(defaultCollapsed);

    const isControlled = controlledCollapsed !== undefined;
    const isCollapsed = isControlled ? controlledCollapsed : internalCollapsed;

    // 向父级 Layout 注册 Sider，以便自动切换水平布局
    useEffect(() => {
      if (!layoutCtx) return;
      layoutCtx.addSider(siderId);
      return () => {
        layoutCtx.removeSider(siderId);
      };
    }, [layoutCtx, siderId]);

    // 响应式断点监听
    useEffect(() => {
      if (!breakpoint || typeof window === 'undefined' || !window.matchMedia) {
        return;
      }
      const maxWidth = BREAKPOINT_MAP[breakpoint] - 0.02;
      const mql = window.matchMedia(`(max-width: ${maxWidth}px)`);

      const applyMatch = (matches: boolean, emitCollapse: boolean) => {
        onBreakpoint?.(matches);
        if (emitCollapse) {
          if (!isControlled) {
            setInternalCollapsed(matches);
          }
          onCollapse?.(matches, 'responsive');
        }
      };

      // 初始匹配检查
      if (mql.matches) {
        applyMatch(true, true);
      }

      const listener = (e: MediaQueryListEvent) => {
        applyMatch(e.matches, true);
      };

      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', listener);
        return () => mql.removeEventListener('change', listener);
      }
      // 旧版浏览器兜底
      mql.addListener?.(listener);
      return () => {
        mql.removeListener?.(listener);
      };
    }, [breakpoint, isControlled, onBreakpoint, onCollapse]);

    const siderWidth = isCollapsed ? collapsedWidth : width;

    const handleToggle = useCallback(() => {
      const next = !isCollapsed;
      if (!isControlled) {
        setInternalCollapsed(next);
      }
      onCollapse?.(next, 'clickTrigger');
    }, [isCollapsed, isControlled, onCollapse]);

    const cls = classNames(
      prefixCls('layout-sider'),
      isCollapsed && prefixCls('layout-sider-collapsed'),
      isCollapsed &&
        collapsedWidth === 0 &&
        prefixCls('layout-sider-zero-width'),
      className,
    );

    const shouldRenderTrigger = collapsible && trigger !== null;

    return (
      <aside
        ref={ref}
        className={cls}
        style={{ ...style, width: siderWidth, flexShrink: 0 }}
        role={role}
        aria-label={ariaLabel ?? locale.layout.siderAriaLabel}
        {...rest}
      >
        <div className={prefixCls('layout-sider-content')}>{children}</div>
        {shouldRenderTrigger && (
          <button
            type="button"
            className={prefixCls('layout-sider-trigger')}
            onClick={handleToggle}
            aria-label={
              isCollapsed
                ? locale.layout.expandSiderAriaLabel
                : locale.layout.collapseSiderAriaLabel
            }
            aria-expanded={!isCollapsed}
          >
            {trigger !== undefined ? (
              trigger
            ) : (
              <span
                style={{
                  display: 'inline-flex',
                  transition:
                    'transform var(--aura-duration-normal) var(--aura-easing)',
                  transform: isCollapsed ? 'rotate(180deg)' : 'rotate(0deg)',
                }}
              >
                <ChevronLeft size={16} />
              </span>
            )}
          </button>
        )}
      </aside>
    );
  },
);

LayoutSider.displayName = 'Layout.Sider';

/* ===== LayoutFooter ===== */

export type LayoutFooterProps = HTMLAttributes<HTMLElement>;

const LayoutFooter = forwardRef<HTMLElement, LayoutFooterProps>(
  ({ className, style, children, role = 'contentinfo', ...rest }, ref) => {
    const cls = classNames(prefixCls('layout-footer'), className);
    return (
      <footer ref={ref} className={cls} style={style} role={role} {...rest}>
        {children}
      </footer>
    );
  },
);

LayoutFooter.displayName = 'Layout.Footer';

/* ===== Layout 主组件 ===== */

export interface LayoutProps extends HTMLAttributes<HTMLElement> {
  /** 是否包含侧边栏（缺省自动探测子 Layout.Sider） */
  hasSider?: boolean;
}

const LayoutBase = forwardRef<HTMLDivElement, LayoutProps>(
  ({ hasSider, className, style, children, role, ...rest }, ref) => {
    const [siders, setSiders] = useState<string[]>([]);

    const addSider = useCallback((id: string) => {
      setSiders((prev) => (prev.includes(id) ? prev : [...prev, id]));
    }, []);

    const removeSider = useCallback((id: string) => {
      setSiders((prev) => prev.filter((item) => item !== id));
    }, []);

    const ctxValue = useMemo(
      () => ({ addSider, removeSider }),
      [addSider, removeSider],
    );

    // 静态探测直接子元素 + 上下文动态探测，兼顾首帧与封装场景
    const hasDirectSider = React.Children.toArray(children).some(
      (child) => React.isValidElement(child) && child.type === LayoutSider,
    );
    const resolvedHasSider =
      typeof hasSider === 'boolean'
        ? hasSider
        : hasDirectSider || siders.length > 0;

    const cls = classNames(
      prefixCls('layout'),
      resolvedHasSider && prefixCls('layout-has-sider'),
      className,
    );

    return (
      <LayoutContext.Provider value={ctxValue}>
        <section
          ref={ref as React.Ref<HTMLElement>}
          className={cls}
          style={style}
          role={role}
          {...rest}
        >
          {children}
        </section>
      </LayoutContext.Provider>
    );
  },
);

LayoutBase.displayName = 'Layout';

/* ===== 复合组件导出 ===== */

interface LayoutComponent extends React.ForwardRefExoticComponent<
  LayoutProps & React.RefAttributes<HTMLDivElement>
> {
  Header: typeof LayoutHeader;
  Body: typeof LayoutBody;
  Content: typeof LayoutBody;
  Sider: typeof LayoutSider;
  Footer: typeof LayoutFooter;
}

const Layout = LayoutBase as unknown as LayoutComponent;
Layout.Header = LayoutHeader;
Layout.Body = LayoutBody;
Layout.Content = LayoutBody;
Layout.Sider = LayoutSider;
Layout.Footer = LayoutFooter;

export { Layout };
