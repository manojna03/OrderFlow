
import type { OrderStatus } from "../types/api";

const styles: Record<OrderStatus, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  RESERVED: "bg-blue-100 text-blue-700",
  CONFIRMING: "bg-indigo-100 text-indigo-700",
  CANCELLING: "bg-orange-100 text-orange-700",
  CONFIRMED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-slate-200 text-slate-700",
  FAILED: "bg-red-100 text-red-700",
};

export default function StatusBadge({
  status,
}: {
  status: OrderStatus;
}) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}
