
import { useState } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";

import {
  getOrders,
  confirmOrder,
  cancelOrder,
} from "../../api/order.api";

import { getErrorMessage } from "../../api/client";
import {
  formatCurrency,
  formatDate,
  shortId,
} from "../../utils/format";

import StatusBadge from "../../components/StatusBadge";
import Pagination from "../../components/Pagination";

export default function ManageOrders() {
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("ALL");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const limit = 10;

  const ordersQuery = useQuery({
    queryKey: ["orders", "admin", page, limit],
    queryFn: () => getOrders(page, limit),
    refetchInterval: 10000,
  });

  const actionMutation = useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: string;
      action: "confirm" | "cancel";
    }) =>
      action === "confirm"
        ? confirmOrder(id)
        : cancelOrder(id),

    onSuccess: (order) => {
      setMessage(
        `Order ${shortId(order.id)} is now ${order.status}.`
      );
      setError("");
    },

    onError: (error) => {
      setError(getErrorMessage(error));
    },

    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: ["orders"],
      });

      void queryClient.invalidateQueries({
        queryKey: ["products"],
      });
    },
  });

  function handleAction(
    id: string,
    action: "confirm" | "cancel"
  ) {
    if (actionMutation.isPending) return;

    if (!window.confirm(`Are you sure you want to ${action} this order?`)) {
      return;
    }

    setMessage("");
    setError("");

    actionMutation.mutate({ id, action });
  }

  const orders = ordersQuery.data?.orders ?? [];

  const filteredOrders = orders.filter(
    (order) => status === "ALL" || order.status === status
  );

  const confirmedValue = orders
    .filter((order) => order.status === "CONFIRMED")
    .reduce((sum, order) => sum + Number(order.total_amount), 0);

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Order Management
          </h1>

          <p className="text-slate-500 mt-2">
            Monitor and manage customer orders.
          </p>
        </div>

        <button
          onClick={() => void ordersQuery.refetch()}
          className="flex items-center gap-2 border bg-white rounded-lg px-4 py-2"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5 mt-6">
        {[
          ["Orders on page", orders.length],
          [
            "Reserved on page",
            orders.filter((o) => o.status === "RESERVED").length,
          ],
          [
            "Confirmed on page",
            orders.filter((o) => o.status === "CONFIRMED").length,
          ],
          ["Confirmed order value", formatCurrency(confirmedValue)],
        ].map(([label, value]) => (
          <div
            key={label}
            className="bg-white border border-slate-200 rounded-xl p-5"
          >
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-2xl font-bold mt-3">{value}</p>
          </div>
        ))}
      </div>

      {message && (
        <div role="status" className="mt-5 bg-emerald-50 text-emerald-700 p-4 rounded-lg">
          {message}
        </div>
      )}

      {error && (
        <div role="alert" className="mt-5 bg-red-50 text-red-700 p-4 rounded-lg">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 mt-6">
        <label className="text-sm font-medium" htmlFor="status">
          Filter current page:
        </label>

        <select
          id="status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="bg-white border border-slate-300 rounded-lg px-4 py-2"
        >
          {[
            "ALL",
            "PENDING",
            "RESERVED",
            "CONFIRMING",
            "CANCELLING",
            "CONFIRMED",
            "CANCELLED",
            "FAILED",
          ].map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>

      {ordersQuery.isPending && (
        <p className="mt-6 text-slate-500">Loading orders...</p>
      )}

      {ordersQuery.isError && (
        <p className="mt-6 text-red-600">
          {getErrorMessage(ordersQuery.error)}
        </p>
      )}

      <div className="bg-white border border-slate-200 rounded-xl mt-6 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              {[
                "Order",
                "Customer",
                "Products",
                "Amount",
                "Status",
                "Actions",
              ].map((heading) => (
                <th key={heading} className="p-4 font-medium">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {filteredOrders.map((order) => (
              <tr key={order.id} className="border-t border-slate-100">
                <td className="p-4">
                  <p className="font-semibold">
                    #{shortId(order.id)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {formatDate(order.created_at)}
                  </p>
                </td>

                <td className="p-4">
                  <span title={order.customer_id}>
                    {shortId(order.customer_id)}
                  </span>
                </td>

                <td className="p-4">
                  {order.items?.map((item) => (
                    <div key={item.id} className="mb-1">
                      {item.product_name}
                      <span className="text-slate-500">
                        {" "}× {item.quantity}
                      </span>
                    </div>
                  ))}
                </td>

                <td className="p-4 font-semibold whitespace-nowrap">
                  {formatCurrency(order.total_amount)}
                </td>

                <td className="p-4">
                  <StatusBadge status={order.status} />

                  {order.failure_reason && (
                    <p className="text-xs text-red-600 mt-2">
                      {order.failure_reason}
                    </p>
                  )}
                </td>

                <td className="p-4">
                  {order.status === "RESERVED" ? (
                    <div className="flex flex-wrap gap-2">
                      <button
                        disabled={actionMutation.isPending}
                        onClick={() => handleAction(order.id, "confirm")}
                        className="bg-emerald-600 text-white rounded-lg px-3 py-2 disabled:opacity-50"
                      >
                        Confirm
                      </button>

                      <button
                        disabled={actionMutation.isPending}
                        onClick={() => handleAction(order.id, "cancel")}
                        className="border border-red-200 text-red-600 rounded-lg px-3 py-2 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </td>
              </tr>
            ))}

            {ordersQuery.isSuccess && filteredOrders.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-500">
                  No matching orders.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        page={page}
        hasNext={orders.length === limit}
        onPageChange={setPage}
        loading={ordersQuery.isFetching}
      />
    </div>
  );
}
