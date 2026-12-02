import React, { forwardRef, useState, useCallback } from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import { ChevronLeft, ChevronRight } from '@aura-react-comp/icons';
import { Select } from '../select';
import { formatLocaleMessage, useLocale } from '../locale';
import './index.less';

/* ===== 页码范围计算 ===== */

/**
 * 生成应显示的页码数组
 * 超过 7 页时用 -1 表示省略号
 */
function generatePages(current: number, totalPages: number): number[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: number[] = [1];

  if (current <= 4) {
    // 靠近开头
    pages.push(2, 3, 4, 5, -1, totalPages);
  } else if (current >= totalPages - 3) {
    // 靠近末尾
    pages.push(
      -1,
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    );
  } else {
    // 中间
    pages.push(-1, current - 1, current, current + 1, -1, totalPages);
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
  /** 每页条数
   *  @default 10
   */
  pageSize?: number;
  /** 数据总条数 */
  total: number;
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
  /** 尺寸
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
      total,
      showSizeChanger = false,
      pageSizeOptions = [10, 20, 50, 100],
      showTotal,
      onShowSizeChange,
      showQuickJumper = false,
      size = 'md',
      onChange,
      className,
      style,
    },
    ref,
  ) => {
    const locale = useLocale();

    /* --- 受控/非受控 --- */
    const [internalCurrent, setInternalCurrent] = useState(defaultCurrent);
    const [internalPageSize, setInternalPageSize] = useState(
      controlledPageSize ?? 10,
    );

    const isControlled = controlledCurrent !== undefined;
    const currentPage = isControlled ? controlledCurrent : internalCurrent;
    const pageSize = controlledPageSize ?? internalPageSize;

    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    /* --- 翻页逻辑 --- */
    const goToPage = useCallback(
      (page: number) => {
        const safePage = Math.max(1, Math.min(page, totalPages));
        if (!isControlled) {
          setInternalCurrent(safePage);
        }
        onChange?.(safePage, pageSize);
      },
      [isControlled, totalPages, onChange, pageSize],
    );

    const handlePageSizeChange = useCallback(
      (newPageSize: number) => {
        const prevPage = currentPage;
        if (controlledPageSize === undefined) {
          setInternalPageSize(newPageSize);
        }
        // 切换 pageSize 后回到第一页
        const newTotalPages = Math.max(1, Math.ceil(total / newPageSize));
        if (!isControlled) {
          setInternalCurrent(1);
        }
        onShowSizeChange?.(prevPage, newPageSize);
        onChange?.(1, newPageSize);
        void newTotalPages;
      },
      [
        controlledPageSize,
        isControlled,
        onChange,
        onShowSizeChange,
        total,
        currentPage,
      ],
    );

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

    /* --- Quick Jumper --- */
    const [jumperValue, setJumperValue] = useState('');
    const handleJumperSubmit = useCallback(() => {
      const page = parseInt(jumperValue, 10);
      if (!isNaN(page) && page >= 1 && page <= totalPages) {
        goToPage(page);
      }
      setJumperValue('');
    }, [jumperValue, totalPages, goToPage]);

    /* --- className --- */
    const wrapperCls = classNames(
      prefixCls('pagination'),
      prefixCls(`pagination-${size}`),
      className,
    );

    /* --- 上一页/下一页箭头 --- */
    const prevDisabled = currentPage <= 1;
    const nextDisabled = currentPage >= totalPages;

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

        {/* 页码按钮 */}
        <div className={prefixCls('pagination-pages')}>
          {pages.map((page, index) => {
            if (page === -1) {
              return (
                <span
                  key={`ellipsis-${index}`}
                  className={prefixCls('pagination-ellipsis')}
                  aria-hidden="true"
                >
                  ...
                </span>
              );
            }
            const isActive = page === currentPage;
            return (
              <button
                key={page}
                type="button"
                className={classNames(
                  prefixCls('pagination-btn'),
                  isActive && prefixCls('pagination-btn-active'),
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

        {/* 每页条数选择器（使用组件库自有的 Select，保证与整体视觉一致） */}
        {showSizeChanger && (
          <Select
            className={prefixCls('pagination-size-changer')}
            size={size}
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
        {showQuickJumper && (
          <div className={prefixCls('pagination-jumper')}>
            <span className={prefixCls('pagination-jumper-text')}>
              {locale.pagination.jumpTo}
            </span>
            <input
              className={prefixCls('pagination-jumper-input')}
              value={jumperValue}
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
