import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";

export interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  page,
  pageSize,
  total,
  onPageChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
      <div className="text-[12px] tabular-nums text-[var(--text-2)]">
        Showing <span className="font-semibold text-[var(--text)]">{start}</span>–
        <span className="font-semibold text-[var(--text)]">{end}</span> of{" "}
        <span className="font-semibold text-[var(--text)]">{total}</span> records
      </div>
      <div className="flex items-center gap-1.5">
        <Button
          variant="secondary"
          size="xs"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          icon={<ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.75} />}
        >
          Previous
        </Button>
        <span className="px-2.5 text-[12px] font-medium tabular-nums text-[var(--text-2)]">
          Page {page} / {totalPages}
        </span>
        <Button
          variant="secondary"
          size="xs"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} />
        </Button>
      </div>
    </div>
  );
};
