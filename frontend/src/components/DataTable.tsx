import React, { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "../utils/cn";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: "left" | "right" | "center";
  widthClass?: string;
  render: (row: T) => React.ReactNode;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  rowKey: (row: T, index: number) => string;
  loading?: boolean;
  emptyState?: React.ReactNode;
  renderExpandedRow?: (row: T) => React.ReactNode;
  onRowClick?: (row: T) => void;
  compact?: boolean;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  loading = false,
  emptyState,
  renderExpandedRow,
  onRowClick,
  compact = false,
}: DataTableProps<T>) {
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set());

  const toggleExpand = (key: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  if (!data.length && loading) {
    return (
      <div className="overflow-x-auto rounded-[6px] border border-[var(--border)] bg-[var(--surface)]" aria-busy="true">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-2)]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "text-[11px] font-medium uppercase tracking-wider text-[var(--text-3)] whitespace-nowrap px-3 py-2",
                    col.widthClass
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {[0, 1, 2, 3].map((rowIdx) => (
              <tr key={rowIdx} className={compact ? "h-9" : "h-10"}>
                {columns.map((col) => (
                  <td key={col.key} className="px-3 py-2">
                    <div className="h-3.5 w-3/4 rounded-[6px] aegis-skeleton" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (!data.length && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <div className="overflow-x-auto rounded-[6px] border border-[var(--border)] bg-[var(--surface)]">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-[var(--border)] bg-[var(--surface-2)]">
            {renderExpandedRow && <th className="w-8 px-2 py-2" aria-label="Expand row" />}
            {columns.map((col) => (
              <th
                key={col.key}
                className={cn(
                  "text-[11px] font-medium uppercase tracking-wider text-[var(--text-3)] whitespace-nowrap px-3 py-2",
                  col.align === "right" && "text-right",
                  col.align === "center" && "text-center",
                  col.widthClass
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">
          {data.map((row, index) => {
            const key = rowKey(row, index);
            const isExpanded = expandedKeys.has(key);
            return (
              <React.Fragment key={key}>
                <tr
                  onClick={() => onRowClick?.(row)}
                  className={cn(
                    "transition-colors duration-150 hover:bg-[var(--surface-2)]",
                    compact ? "h-9" : "h-10",
                    onRowClick && "cursor-pointer"
                  )}
                >
                  {renderExpandedRow && (
                    <td className="px-2 py-1.5 align-middle">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleExpand(key);
                        }}
                        aria-label={isExpanded ? "Collapse row details" : "Expand row details"}
                        className="p-1 rounded-[4px] hover:bg-[var(--border)] text-[var(--text-3)] cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.75} />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                        )}
                      </button>
                    </td>
                  )}
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        "text-[13px] text-[var(--text)] align-middle px-3",
                        compact ? "py-1.5" : "py-2",
                        col.align === "right" && "text-right",
                        col.align === "center" && "text-center"
                      )}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
                {renderExpandedRow && isExpanded && (
                  <tr className="bg-[var(--surface-2)]">
                    <td colSpan={columns.length + 1} className="px-4 py-3 border-t border-[var(--border)]">
                      {renderExpandedRow(row)}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
