import React from 'react';
import type {
  TableColumn,
  TableColumnGroupProps,
  TableColumnProps,
} from './types';

/**
 * JSX 声明式列组件（<Table.Column />）。
 * 本身不渲染 DOM，由 Table 扫描 children 转换为标准 columns 配置。
 */
export function TableColumnJSX<
  T extends Record<string, unknown> = Record<string, unknown>,
>(_props: TableColumnProps<T>): React.ReactElement | null {
  return null;
}
TableColumnJSX.displayName = 'TableColumn';

/**
 * JSX 声明式分组表头组件（<Table.ColumnGroup />）。
 * 本身不渲染 DOM，由 Table 扫描 children 转换为带 children 的分组列配置。
 */
export function TableColumnGroupJSX<
  T extends Record<string, unknown> = Record<string, unknown>,
>(_props: TableColumnGroupProps<T>): React.ReactElement | null {
  return null;
}
TableColumnGroupJSX.displayName = 'TableColumnGroup';

/** 将 JSX <Table.Column> / <Table.ColumnGroup> 递归解析为标准 TableColumn 数组 */
export function parseColumnsFromChildren<
  T extends Record<string, unknown> = Record<string, unknown>,
>(children: React.ReactNode): TableColumn<T>[] {
  const result: TableColumn<T>[] = [];

  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;

    if (child.type === React.Fragment) {
      const fragProps = child.props as { children?: React.ReactNode };
      result.push(...parseColumnsFromChildren<T>(fragProps.children));
      return;
    }

    if (child.type === TableColumnJSX) {
      const props = child.props as TableColumnProps<T>;
      const colKey = child.key !== null ? String(child.key) : undefined;
      result.push({
        ...props,
        ...(colKey !== undefined ? { key: colKey } : undefined),
      });
      return;
    }

    if (child.type === TableColumnGroupJSX) {
      const props = child.props as TableColumnGroupProps<T>;
      const { children: groupChildren, ...restProps } = props;
      const colKey = child.key !== null ? String(child.key) : undefined;
      result.push({
        ...restProps,
        ...(colKey !== undefined ? { key: colKey } : undefined),
        children: parseColumnsFromChildren<T>(groupChildren),
      });
    }
  });

  return result;
}
