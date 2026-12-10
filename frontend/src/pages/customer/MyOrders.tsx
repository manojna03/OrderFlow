
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ShoppingCart, RefreshCw, Check, X } from "lucide-react";

import {
  getOrders,
  confirmOrder,
  cancelOrder,
} from "../../api/order.api";

import { getErrorMessage } from "../../api/client";
import { formatCurrency, formatDate, shortId } from "../../utils/format";
import { useAuth } from "../../context/AuthContext";

import StatusBadge from "../../components/StatusBadge";
import Pagination from "../../components/Pagination";

export default function MyOrders() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const limit = 10;

  const ordersQuery = useQuery({
    queryKey: ["orders", user?.id, page, limit],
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
        queryKey: ["orders", user?.id],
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

    setError("");
    setMessage("");

    actionMutation.mutate({ id, action });
  }

  const orders = ordersQuery.data?.orders ?? [];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            My Orders
          </h1>

          <p className="text-slate-500 mt-2">
            Track, confirm and manage your orders.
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

      {message && (
        <div role="status" className="mt-6 bg-emerald-50 text-emerald-700 rounded-lg p-4">
          {message}
        </div>
      )}

      {error && (
        <div role="alert" className="mt-6 bg-red-50 text-red-700 rounded-lg p-4">
          {error}
        </div>
      )}

      {ordersQuery.isPending && (
        <p className="mt-8 text-slate-500">
          Loading orders...
        </p>
      )}

      {ordersQuery.isError && (
        <p className="mt-8 text-red-600">
          {getErrorMessage(ordersQuery.error)}
        </p>
      )}

      {ordersQuery.isSuccess && orders.length === 0 && (
        <div className="mt-8 bg-white border rounded-xl p-12 text-center">
          <ShoppingCart size={42} className="mx-auto text-slate-300 mb-4" />
          <h2 className="text-lg font-semibold">
            No orders yet
          </h2>
          <p className="text-slate-500 mt-2">
            Your orders will appear here.
          </p>
        </div>
      )}

      <div className="space-y-5 mt-6">
        {orders.map((order) => (
          <div
            key={order.id}
            className="bg-white border border-slate-200 rounded-xl overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-semibold">
                  Order #{shortId(order.id)}
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  {formatDate(order.created_at)}
                </p>
              </div>

              <StatusBadge status={order.status} />
            </div>

            <div className="p-5">
              {order.items?.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap justify-between gap-3 py-3"
                >
                  <div>
                    <p className="font-medium">
                      {item.product_name}
                    </p>

                    <p className="text-sm text-slate-500 mt-1">
                      Quantity: {item.quantity} × {formatCurrency(item.unit_price)}
                    </p>
                  </div>

                  <span className="font-semibold">
                    {formatCurrency(item.subtotal)}
                  </span>
                </div>
              ))}

              {order.failure_reason && (
                <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg mt-3">
                  {order.failure_reason}
                </div>
              )}

              {["PENDING", "CONFIRMING", "CANCELLING"].includes(order.status) && (
                <div className="bg-amber-50 text-amber-700 text-sm p-3 rounded-lg mt-3">
                  This order is being processed or awaiting recovery.
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">
                  Total amount
                </p>

                <p className="text-xl font-bold">
                  {formatCurrency(order.total_amount)}
                </p>
              </div>

              {order.status === "RESERVED" && (
                <div className="flex flex-wrap gap-3">
                  <button
                    disabled={actionMutation.isPending}
                    onClick={() => handleAction(order.id, "cancel")}
                    className="flex items-center gap-2 border border-red-200 text-red-600 rounded-lg px-4 py-2 text-sm font-semibold hover:bg-red-50 disabled:opacity-50"
                  >
                    <X size={16} />
                    Cancel
                  </button>

                  <button
                    disabled={actionMutation.isPending}
                    onClick={() => handleAction(order.id, "confirm")}
                    className="flex items-center gap-2 bg-emerald-600 text-white rounded-lg px-4 py-2 text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Check size={16} />
                    Confirm Order
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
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
