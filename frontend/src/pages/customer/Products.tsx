
import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Package, ShoppingCart, Search, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";

import { getProducts } from "../../api/product.api";
import { createOrder } from "../../api/order.api";
import { getErrorMessage } from "../../api/client";
import { formatCurrency } from "../../utils/format";
import { useAuth } from "../../context/AuthContext";
import Pagination from "../../components/Pagination";

import type { CreateOrderInput } from "../../api/order.api";

export default function Products() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const pendingOrder = useRef<CreateOrderInput | null>(null);

  const limit = 12;

  const productsQuery = useQuery({
    queryKey: ["products", page, limit],
    queryFn: () => getProducts(page, limit),
  });

  const orderMutation = useMutation({
    mutationFn: createOrder,

    onSuccess: (order) => {
      pendingOrder.current = null;

      setMessage(
        `Order ${order.id.slice(0, 8).toUpperCase()} created. Status: ${order.status}`
      );

      setError("");

      void queryClient.invalidateQueries({
        queryKey: ["products"],
      });

      void queryClient.invalidateQueries({
        queryKey: ["orders", user?.id],
      });
    },

    onError: (error) => {
      setError(
        `${getErrorMessage(error)}. Check My Orders or retry the same request.`
      );

      void queryClient.invalidateQueries({
        queryKey: ["products"],
      });

      void queryClient.invalidateQueries({
        queryKey: ["orders", user?.id],
      });
    },
  });

  function placeOrder(productId: string, availableStock: number) {
    if (orderMutation.isPending) return;

    setMessage("");
    setError("");

    const quantity = quantities[productId] ?? 1;

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > availableStock ||
      quantity > 1000000
    ) {
      setError("Please enter a valid quantity.");
      return;
    }

    if (pendingOrder.current) {
      setError("Resolve the previous order request before starting another.");
      return;
    }

    const input = {
      product_id: productId,
      quantity,
      idempotency_key: crypto.randomUUID(),
    };

    pendingOrder.current = input;
    orderMutation.mutate(input);
  }

  const products = productsQuery.data?.products ?? [];

  const filteredProducts = products.filter((product) =>
    `${product.name} ${product.sku} ${product.description ?? ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Browse Products
          </h1>
          <p className="text-slate-500 mt-2">
            Explore inventory and reserve available products.
          </p>
        </div>

        <button
          onClick={() => void productsQuery.refetch()}
          className="flex items-center gap-2 border bg-white rounded-lg px-4 py-2"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {message && (
        <div role="status" className="mt-6 bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-lg">
          {message}
          <Link to="/customer/orders" className="ml-3 underline font-semibold">
            View orders
          </Link>
        </div>
      )}

      {error && (
        <div role="alert" className="mt-6 bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg">
          <p>{error}</p>

          {pendingOrder.current && (
            <div className="flex flex-wrap gap-3 mt-3">
              <button
                disabled={orderMutation.isPending}
                onClick={() => {
                  if (pendingOrder.current) {
                    orderMutation.mutate(pendingOrder.current);
                  }
                }}
                className="bg-red-700 text-white px-3 py-2 rounded-lg"
              >
                Retry same order
              </button>

              <Link to="/customer/orders" className="px-3 py-2 underline">
                Check My Orders
              </Link>

              <button
                disabled={orderMutation.isPending}
                onClick={() => {
                  if (window.confirm(
                    "Have you checked whether the previous order was created? Starting a new request may create another order."
                  )) {
                    pendingOrder.current = null;
                    setError("");
                  }
                }}
                className="border border-red-300 px-3 py-2 rounded-lg"
              >
                Clear previous attempt
              </button>
            </div>
          )}
        </div>
      )}

      <div className="relative mt-6 max-w-md">
        <Search size={18} className="absolute left-3 top-3 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products on this page..."
          className="w-full bg-white border border-slate-200 rounded-lg pl-10 pr-4 py-2.5"
        />
      </div>

      {productsQuery.isPending && (
        <p className="mt-8 text-slate-500">Loading products...</p>
      )}

      {productsQuery.isError && (
        <p className="mt-8 text-red-600">
          {getErrorMessage(productsQuery.error)}
        </p>
      )}

      {productsQuery.isSuccess && filteredProducts.length === 0 && (
        <div className="mt-8 bg-white rounded-xl border p-10 text-center text-slate-500">
          No products found.
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 mt-6">
        {filteredProducts.map((product) => {
          const quantity = quantities[product.id] ?? 1;

          return (
            <div
              key={product.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="h-36 bg-indigo-50 flex items-center justify-center">
                <Package size={48} className="text-indigo-400" />
              </div>

              <div className="p-5">
                <p className="text-xs text-slate-400 uppercase tracking-wide">
                  {product.sku}
                </p>

                <h2 className="text-lg font-semibold mt-2">
                  {product.name}
                </h2>

                <p className="text-sm text-slate-500 mt-2 min-h-10">
                  {product.description || "No description available"}
                </p>

                <div className="flex items-center justify-between mt-5">
                  <span className="text-xl font-bold">
                    {formatCurrency(product.price)}
                  </span>

                  <span className={`text-xs font-semibold rounded-full px-3 py-1 ${
                    product.available_stock > 0
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-red-100 text-red-700"
                  }`}>
                    {product.available_stock > 0
                      ? `${product.available_stock} in stock`
                      : "Out of stock"}
                  </span>
                </div>

                <div className="flex items-center gap-3 mt-5">
                  <input
                    type="number"
                    aria-label={`Quantity for ${product.name}`}
                    min={1}
                    max={Math.min(product.available_stock, 1000000)}
                    value={quantity}
                    disabled={product.available_stock === 0 || orderMutation.isPending}
                    onChange={(e) =>
                      setQuantities((previous) => ({
                        ...previous,
                        [product.id]: Number(e.target.value),
                      }))
                    }
                    className="w-20 border border-slate-300 rounded-lg px-3 py-2"
                  />

                  <button
                    disabled={
                      product.available_stock === 0 ||
                      orderMutation.isPending ||
                      pendingOrder.current !== null
                    }
                    onClick={() =>
                      placeOrder(product.id, product.available_stock)
                    }
                    className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-2.5 text-sm font-semibold disabled:opacity-50"
                  >
                    <ShoppingCart size={17} />
                    Place Order
                  </button>
                </div>

                <p className="text-sm text-slate-500 mt-3">
                  Estimated total: {formatCurrency(Number(product.price) * quantity)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <Pagination
        page={page}
        hasNext={products.length === limit}
        onPageChange={setPage}
        loading={productsQuery.isFetching}
      />
    </div>
  );
}
