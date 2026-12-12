import React from 'react';
import { classNames, prefixCls } from '@aura-react-comp/shared';
import type {
  TableSummaryCellProps,
  TableSummaryProps,
  TableSummaryRowProps,
} from './types';

/** 表格总结栏行（用于 Table.Summary 内） */
export const TableSummaryRow: React.FC<TableSummaryRowProps> = ({
  className,
  children,
  ...rest
}) => (
  <tr
    {...rest}
    className={classNames(prefixCls('table-summary-row'), className)}
  >
    {children}
  </tr>
);
TableSummaryRow.displayName = 'TableSummaryRow';

/** 表格总结栏单元格（用于 Table.Summary.Row 内） */
export const TableSummaryCell: React.FC<TableSummaryCellProps> = ({
  index: _index,
  colSpan,
  rowSpan,
  align,
  className,
  style,
  children,
  ...rest
}) => {
  const mergedStyle: React.CSSProperties = align
    ? { textAlign: align, ...style }
    : (style ?? {});

  return (
    <td
      {...rest}
      colSpan={colSpan}
      rowSpan={rowSpan}
      style={mergedStyle}
      className={classNames(
        prefixCls('table-cell'),
        prefixCls('table-summary-cell'),
        className,
      )}
    >
      {children}
    </td>
  );
};
TableSummaryCell.displayName = 'TableSummaryCell';

/** 表格总结栏容器（配合 Table 的 summary 属性使用，支持 fixed="top" | "bottom"） */
const TableSummaryBase: React.FC<TableSummaryProps> = ({ fixed, children }) => {
  if (fixed === 'top') {
    return (
      <tbody
        className={classNames(
          prefixCls('table-summary'),
          prefixCls('table-summary-fixed-top'),
        )}
      >
        {children}
      </tbody>
    );
  }

  return (
    <tfoot
      className={classNames(
        prefixCls('table-summary'),
        fixed && prefixCls('table-summary-fixed-bottom'),
      )}
    >
      {children}
    </tfoot>
  );
};
TableSummaryBase.displayName = 'TableSummary';

export type TableSummaryComponent = React.FC<TableSummaryProps> & {
  Row: typeof TableSummaryRow;
  Cell: typeof TableSummaryCell;
};

export const TableSummary = Object.assign(TableSummaryBase, {
  Row: TableSummaryRow,
  Cell: TableSummaryCell,
}) as TableSummaryComponent;
