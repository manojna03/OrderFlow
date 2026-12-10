
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  hasNext: boolean;
  onPageChange: (page: number) => void;
  loading?: boolean;
}

export default function Pagination({
  page,
  hasNext,
  onPageChange,
  loading = false,
}: PaginationProps) {
  const buttonClass =
    "flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100 disabled:opacity-40";

  return (
    <div className="flex items-center justify-between mt-6">

      <button
        disabled={page <= 1 || loading}
        onClick={() => onPageChange(page - 1)}
        className={buttonClass}
      >
        <ChevronLeft size={16} />
        Previous
      </button>

      <span className="text-sm text-slate-500">
        Page {page}
      </span>

      <button
        disabled={!hasNext || loading}
        onClick={() => onPageChange(page + 1)}
        className={buttonClass}
      >
        Next
        <ChevronRight size={16} />
      </button>

    </div>
  );
}
