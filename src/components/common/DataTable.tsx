import React from 'react';

export interface ColumnDef<T> {
  key: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  widthClass?: string;
  render: (row: T) => React.ReactNode;
}

export interface DataTableProps<T> {
  columns: Array<ColumnDef<T>>;
  data: T[];
  keyExtractor: (row: T) => string;
  emptyMessage?: string;
  loading?: boolean;
  minWidthClass?: string;
  onRowClick?: (row: T) => void;
  className?: string;
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  emptyMessage = 'No records available.',
  loading = false,
  minWidthClass = 'min-w-[640px]',
  onRowClick,
  className = '',
}: DataTableProps<T>): React.ReactElement {
  if (loading) {
    return (
      <div className="py-10 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
        Loading records from REST API...
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="py-10 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className={`overflow-x-auto custom-scroll ${className}`}>
      <table className={`w-full text-left text-xs border-collapse ${minWidthClass}`}>
        <thead>
          <tr
            className="border-b text-[11px] uppercase tracking-wider"
            style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-tertiary)' }}
          >
            {columns.map((col) => (
              <th
                key={col.key}
                className={`py-2.5 px-2 font-semibold ${col.widthClass ?? ''} ${
                  col.align === 'right'
                    ? 'text-right'
                    : col.align === 'center'
                    ? 'text-center'
                    : 'text-left'
                }`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
          {data.map((row) => (
            <tr
              key={keyExtractor(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`apple-spring ${onRowClick ? 'cursor-pointer hover:opacity-90' : ''}`}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`py-3 px-2 ${
                    col.align === 'right'
                      ? 'text-right'
                      : col.align === 'center'
                      ? 'text-center'
                      : 'text-left'
                  }`}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
