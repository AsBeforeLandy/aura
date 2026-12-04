import React, { forwardRef, useState, useCallback, useEffect } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { ChevronLeft, ChevronRight } from '@aura-react-comp/icons';
import { useComponentSize } from '../config-provider';
import { Select } from '../select';
import { formatLocaleMessage, useLocale } from '../locale';
import './index.less';

/* ===== 页码范围计算 ===== */
const ELLIPSIS_PREV = -2;
const ELLIPSIS_NEXT = -1;

/**
 * 生成应显示的页码数组
 * 超过 7 页时用 ELLIPSIS_PREV(-2) / ELLIPSIS_NEXT(-1) 表示前后省略号
 */
function generatePages(current: number, totalPages: number): number[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: number[] = [1];

  if (current <= 4) {
    pages.push(2, 3, 4, 5, ELLIPSIS_NEXT, totalPages);
  } else if (current >= totalPages - 3) {
    pages.push(
      ELLIPSIS_PREV,
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    );
  } else {
    pages.push(
      ELLIPSIS_PREV,
      current - 1,
      current,
      current + 1,
      ELLIPSIS_NEXT,
      totalPages,
    );
  }

  return pages;
}

/* ===== Pagination ===== */
export interface PaginationProps {
  /** 当前页码（受控） */
  current?: number;
  /** 默认页码
   *  @default 1
   */
  defaultCurrent?: number;
  /** 每页条数（受控） */
  pageSize?: number;
  /** 默认每页条数（非受控）
   *  @default 10
   */
  defaultPageSize?: number;
  /** 数据总条数 */
  total: number;
  /** 是否开启简洁模式
   *  @default false
   */
  simple?: boolean;
  /** 只有一页时是否隐藏分页器
   *  @default false
   */
  hideOnSinglePage?: boolean;
  /** 是否禁用分页交互
   *  @default false
   */
  disabled?: boolean;
  /** 是否显示每页条数选择器 */
  showSizeChanger?: boolean;
  /** 每页条数选择器的可选项
   *  @default [10, 20, 50, 100]
   */
  pageSizeOptions?: number[];
  /** 自定义总条数展示，参数为总条数与当前区间 [起始, 结束] */
  showTotal?: (total: number, range: [number, number]) => React.ReactNode;
  /** 每页条数变化回调（独立于 onChange，参数为变化前的页码与新的条数） */
  onShowSizeChange?: (current: number, size: number) => void;
  /** 是否显示快速跳转输入框 */
  showQuickJumper?: boolean;
  /** 尺寸（未传入时继承 ConfigProvider.size）
   *  @default 'md'
   */
  size?: 'sm' | 'md';
  /** 页码或每页条数变化回调 */
  onChange?: (page: number, pageSize: number) => void;
  /** 自定义类名 */
  className?: string;
  /** 自定义样式 */
  style?: React.CSSProperties;
}

export const Pagination = forwardRef<HTMLDivElement, PaginationProps>(
  (
    {
      current: controlledCurrent,
      defaultCurrent = 1,
      pageSize: controlledPageSize,
      defaultPageSize = 10,
      total,
      simple = false,
      hideOnSinglePage = false,
      disabled = false,
      showSizeChanger = false,
      pageSizeOptions = [10, 20, 50, 100],
      showTotal,
      onShowSizeChange,
      showQuickJumper = false,
      size,
      onChange,
      className,
      style,
    },
    ref,
  ) => {
    const locale = useLocale();
    const contextSize = useComponentSize();
    const resolvedSize: 'sm' | 'md' =
      size ?? (contextSize === 'sm' ? 'sm' : 'md');

    /* --- 受控/非受控 --- */
    const [internalCurrent, setInternalCurrent] = useState(defaultCurrent);
    const [internalPageSize, setInternalPageSize] = useState(
      controlledPageSize ?? defaultPageSize,
    );

    const isControlled = controlledCurrent !== undefined;
    const currentPage = isControlled ? controlledCurrent : internalCurrent;
    const pageSize = controlledPageSize ?? internalPageSize;

    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    /* --- 简洁模式输入值同步 --- */
    const [simpleValue, setSimpleValue] = useState(String(currentPage));
    useEffect(() => {
      setSimpleValue(String(currentPage));
    }, [currentPage]);

    /* --- 翻页逻辑 --- */
    const goToPage = useCallback(
      (page: number) => {
        if (disabled) return;
        const safePage = Math.max(1, Math.min(page, totalPages));
        if (!isControlled) {
          setInternalCurrent(safePage);
        }
        onChange?.(safePage, pageSize);
      },
      [disabled, isControlled, totalPages, onChange, pageSize],
    );

    const handlePageSizeChange = useCallback(
      (newPageSize: number) => {
        if (disabled) return;
        const prevPage = currentPage;
        if (controlledPageSize === undefined) {
          setInternalPageSize(newPageSize);
        }
        if (!isControlled) {
          setInternalCurrent(1);
        }
        onShowSizeChange?.(prevPage, newPageSize);
        onChange?.(1, newPageSize);
      },
      [
        disabled,
        controlledPageSize,
        isControlled,
        onChange,
        onShowSizeChange,
        currentPage,
      ],
    );

    /* --- Quick Jumper --- */
    const [jumperValue, setJumperValue] = useState('');
    const handleJumperSubmit = useCallback(() => {
      if (disabled) return;
      const page = parseInt(jumperValue, 10);
      if (!isNaN(page) && page >= 1 && page <= totalPages) {
        goToPage(page);
      }
      setJumperValue('');
    }, [disabled, jumperValue, totalPages, goToPage]);

    const handleSimpleSubmit = useCallback(() => {
      if (disabled) return;
      const page = parseInt(simpleValue, 10);
      if (!isNaN(page) && page >= 1 && page <= totalPages) {
        goToPage(page);
      } else {
        setSimpleValue(String(currentPage));
      }
    }, [disabled, simpleValue, totalPages, goToPage, currentPage]);

    // 只有一页时隐藏
    if (hideOnSinglePage && totalPages <= 1) {
      return null;
    }

    /* --- 总条数展示 --- */
    const range: [number, number] =
      total === 0
        ? [0, 0]
        : [
            (currentPage - 1) * pageSize + 1,
            Math.min(currentPage * pageSize, total),
          ];

    /* --- 页码数组 --- */
    const pages = generatePages(currentPage, totalPages);

    /* --- className --- */
    const wrapperCls = classNames(
      prefixCls('pagination'),
      prefixCls(`pagination-${resolvedSize}`),
      simple && prefixCls('pagination-simple'),
      disabled && prefixCls('pagination-disabled'),
      className,
    );

    /* --- 上一页/下一页箭头 --- */
    const prevDisabled = disabled || currentPage <= 1;
    const nextDisabled = disabled || currentPage >= totalPages;

    return (
      <div
        ref={ref}
        className={wrapperCls}
        style={style}
        role="navigation"
        aria-label={locale.pagination.navAriaLabel}
      >
        {/* 总条数展示 */}
        {showTotal && (
          <span className={prefixCls('pagination-total')}>
            {showTotal(total, range)}
          </span>
        )}

        {/* 上一页 */}
        <button
          type="button"
          className={classNames(
            prefixCls('pagination-btn'),
            prefixCls('pagination-prev'),
            prevDisabled && prefixCls('pagination-btn-disabled'),
          )}
          onClick={() => !prevDisabled && goToPage(currentPage - 1)}
          disabled={prevDisabled}
          aria-label={locale.pagination.prev}
        >
          <ChevronLeft size={14} />
        </button>

        {/* 简洁模式 vs 完整页码列表 */}
        {simple ? (
          <div className={prefixCls('pagination-simple-pager')}>
            <input
              type="text"
              className={prefixCls('pagination-simple-input')}
              value={simpleValue}
              disabled={disabled}
              onChange={(e) => setSimpleValue(e.target.value)}
              onBlur={handleSimpleSubmit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSimpleSubmit();
              }}
              aria-label={locale.pagination.jumpToAriaLabel}
            />
            <span
              className={prefixCls('pagination-simple-slash')}
              aria-hidden="true"
            >
              /
            </span>
            <span className={prefixCls('pagination-simple-total')}>
              {totalPages}
            </span>
          </div>
        ) : (
          <div className={prefixCls('pagination-pages')}>
            {pages.map((page, index) => {
              if (page === ELLIPSIS_PREV || page === ELLIPSIS_NEXT) {
                const isPrevJump = page === ELLIPSIS_PREV;
                const targetPage = isPrevJump
                  ? Math.max(1, currentPage - 5)
                  : Math.min(totalPages, currentPage + 5);
                return (
                  <button
                    key={`ellipsis-${isPrevJump ? 'prev' : 'next'}-${index}`}
                    type="button"
                    disabled={disabled}
                    className={classNames(
                      prefixCls('pagination-ellipsis'),
                      isPrevJump
                        ? prefixCls('pagination-jump-prev')
                        : prefixCls('pagination-jump-next'),
                      disabled && prefixCls('pagination-ellipsis-disabled'),
                    )}
                    onClick={() => goToPage(targetPage)}
                    aria-label={formatLocaleMessage(
                      locale.pagination.pageAriaLabel,
                      { page: targetPage },
                    )}
                  >
                    ...
                  </button>
                );
              }
              const isActive = page === currentPage;
              return (
                <button
                  key={page}
                  type="button"
                  disabled={disabled}
                  className={classNames(
                    prefixCls('pagination-btn'),
                    isActive && prefixCls('pagination-btn-active'),
                    disabled && prefixCls('pagination-btn-disabled'),
                  )}
                  onClick={() => !isActive && goToPage(page)}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={formatLocaleMessage(
                    locale.pagination.pageAriaLabel,
                    { page },
                  )}
                >
                  {page}
                </button>
              );
            })}
          </div>
        )}

        {/* 下一页 */}
        <button
          type="button"
          className={classNames(
            prefixCls('pagination-btn'),
            prefixCls('pagination-next'),
            nextDisabled && prefixCls('pagination-btn-disabled'),
          )}
          onClick={() => !nextDisabled && goToPage(currentPage + 1)}
          disabled={nextDisabled}
          aria-label={locale.pagination.next}
        >
          <ChevronRight size={14} />
        </button>

        {/* 每页条数选择器 */}
        {!simple && showSizeChanger && (
          <Select
            className={prefixCls('pagination-size-changer')}
            size={resolvedSize}
            disabled={disabled}
            value={pageSize}
            options={pageSizeOptions.map((option) => ({
              label: formatLocaleMessage(locale.pagination.itemsPerPage, {
                size: option,
              }),
              value: option,
            }))}
            onChange={(value) => handlePageSizeChange(Number(value))}
            aria-label={locale.pagination.sizeChangerAriaLabel}
          />
        )}

        {/* 快速跳转 */}
        {!simple && showQuickJumper && (
          <div className={prefixCls('pagination-jumper')}>
            <span className={prefixCls('pagination-jumper-text')}>
              {locale.pagination.jumpTo}
            </span>
            <input
              className={prefixCls('pagination-jumper-input')}
              value={jumperValue}
              disabled={disabled}
              onChange={(e) => setJumperValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleJumperSubmit();
              }}
              aria-label={locale.pagination.jumpToAriaLabel}
            />
            {locale.pagination.page && (
              <span className={prefixCls('pagination-jumper-text')}>
                {locale.pagination.page}
              </span>
            )}
          </div>
        )}
      </div>
    );
  },
);

Pagination.displayName = 'Pagination';
