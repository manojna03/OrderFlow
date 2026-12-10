
import { useState } from "react";
import type { FormEvent } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { Plus, Package, RefreshCw } from "lucide-react";

import {
  getProducts,
  createProduct,
  addStock,
} from "../../api/product.api";

import { getErrorMessage } from "../../api/client";
import { formatCurrency } from "../../utils/format";
import Pagination from "../../components/Pagination";

const initialForm = {
  name: "",
  description: "",
  sku: "",
  price: "",
  available_stock: "",
};

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500";

export default function ManageProducts() {
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [stock, setStock] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const limit = 10;

  const productsQuery = useQuery({
    queryKey: ["products", page, limit],
    queryFn: () => getProducts(page, limit),
  });

  const createMutation = useMutation({
    mutationFn: createProduct,

    onSuccess: () => {
      setMessage("Product created successfully.");
      setError("");
      setForm(initialForm);
      setShowForm(false);
      setPage(1);

      void queryClient.invalidateQueries({
        queryKey: ["products"],
      });
    },

    onError: (error) => {
      setError(getErrorMessage(error));
    },
  });

  const stockMutation = useMutation({
    mutationFn: ({
      id,
      quantity,
    }: {
      id: string;
      quantity: number;
    }) => addStock(id, quantity),

    onSuccess: (_, variables) => {
      setMessage("Stock updated successfully.");
      setError("");

      setStock((previous) => ({
        ...previous,
        [variables.id]: "",
      }));

      void queryClient.invalidateQueries({
        queryKey: ["products"],
      });
    },

    onError: (error) => {
      setError(getErrorMessage(error));
    },
  });

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (createMutation.isPending) return;

    setError("");
    setMessage("");

    createMutation.mutate({
      name: form.name.trim(),
      description: form.description.trim(),
      sku: form.sku.trim(),
      price: Number(form.price),
      available_stock: Number(form.available_stock),
    });
  }

  function handleAddStock(id: string) {
    if (stockMutation.isPending) return;

    const quantity = Number(stock[id]);

    setMessage("");
    setError("");

    if (!Number.isInteger(quantity) || quantity <= 0) {
      setError("Enter a valid positive stock quantity.");
      return;
    }

    stockMutation.mutate({ id, quantity });
  }

  const products = productsQuery.data?.products ?? [];

  const availableStock = products.reduce(
    (sum, product) => sum + product.available_stock,
    0
  );

  const reservedStock = products.reduce(
    (sum, product) => sum + product.reserved_stock,
    0
  );

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Inventory Management
          </h1>
          <p className="text-slate-500 mt-2">
            Create products and manage inventory levels.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => void productsQuery.refetch()}
            className="flex items-center gap-2 border bg-white rounded-lg px-4 py-2"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 bg-indigo-600 text-white rounded-lg px-4 py-2 font-medium"
          >
            <Plus size={18} />
            Add Product
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-5 mt-6">
        {[
          ["Products on this page", products.length],
          ["Available units on this page", availableStock],
          ["Reserved units on this page", reservedStock],
        ].map(([label, value]) => (
          <div
            key={label}
            className="bg-white border border-slate-200 rounded-xl p-5"
          >
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-3xl font-bold mt-3">{value}</p>
          </div>
        ))}
      </div>

      {message && (
        <div role="status" className="mt-5 bg-emerald-50 text-emerald-700 rounded-lg p-4">
          {message}
        </div>
      )}

      {error && (
        <div role="alert" className="mt-5 bg-red-50 text-red-700 rounded-lg p-4">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-200 rounded-xl p-6 mt-6"
        >
          <h2 className="text-xl font-semibold mb-5">
            Create New Product
          </h2>

          <div className="grid md:grid-cols-2 gap-5">
            <label className="text-sm font-medium">
              Product Name
              <input
                required
                maxLength={255}
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                className={`${inputClass} mt-2`}
              />
            </label>

            <label className="text-sm font-medium">
              SKU
              <input
                required
                maxLength={100}
                value={form.sku}
                onChange={(e) =>
                  setForm({ ...form, sku: e.target.value })
                }
                className={`${inputClass} mt-2`}
              />
            </label>

            <label className="text-sm font-medium">
              Price (INR)
              <input
                required
                type="number"
                min="0"
                max="9999999999.99"
                step="0.01"
                value={form.price}
                onChange={(e) =>
                  setForm({ ...form, price: e.target.value })
                }
                className={`${inputClass} mt-2`}
              />
            </label>

            <label className="text-sm font-medium">
              Initial Stock
              <input
                required
                type="number"
                min="0"
                max="2147483647"
                step="1"
                value={form.available_stock}
                onChange={(e) =>
                  setForm({
                    ...form,
                    available_stock: e.target.value,
                  })
                }
                className={`${inputClass} mt-2`}
              />
            </label>

            <label className="md:col-span-2 text-sm font-medium">
              Description
              <textarea
                rows={3}
                maxLength={5000}
                value={form.description}
                onChange={(e) =>
                  setForm({
                    ...form,
                    description: e.target.value,
                  })
                }
                className={`${inputClass} mt-2`}
              />
            </label>
          </div>

          <div className="flex justify-end gap-3 mt-5">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="border rounded-lg px-4 py-2"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={createMutation.isPending}
              className="bg-indigo-600 text-white rounded-lg px-5 py-2 disabled:opacity-50"
            >
              {createMutation.isPending
                ? "Creating..."
                : "Create Product"}
            </button>
          </div>
        </form>
      )}

      {productsQuery.isPending && (
        <p className="mt-6 text-slate-500">Loading inventory...</p>
      )}

      {productsQuery.isError && (
        <p className="mt-6 text-red-600">
          {getErrorMessage(productsQuery.error)}
        </p>
      )}

      <div className="bg-white border border-slate-200 rounded-xl mt-6 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              {["Product", "SKU", "Price", "Available", "Reserved", "Add Stock"].map(
                (heading) => (
                  <th key={heading} className="p-4 font-medium whitespace-nowrap">
                    {heading}
                  </th>
                )
              )}
            </tr>
          </thead>

          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-t border-slate-100">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-indigo-50 p-2 rounded-lg">
                      <Package size={20} className="text-indigo-600" />
                    </div>
                    <span className="font-medium">{product.name}</span>
                  </div>
                </td>

                <td className="p-4 text-slate-500">{product.sku}</td>

                <td className="p-4 font-medium">
                  {formatCurrency(product.price)}
                </td>

                <td className="p-4 text-emerald-700 font-semibold">
                  {product.available_stock}
                </td>

                <td className="p-4 text-amber-700 font-semibold">
                  {product.reserved_stock}
                </td>

                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      aria-label={`Stock quantity for ${product.name}`}
                      value={stock[product.id] ?? ""}
                      onChange={(e) =>
                        setStock((previous) => ({
                          ...previous,
                          [product.id]: e.target.value,
                        }))
                      }
                      placeholder="Qty"
                      className="w-20 border rounded-lg px-2 py-2"
                    />

                    <button
                      disabled={stockMutation.isPending}
                      onClick={() => handleAddStock(product.id)}
                      className="bg-indigo-600 text-white rounded-lg px-3 py-2 disabled:opacity-50"
                    >
                      Add
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {productsQuery.isSuccess && products.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-500">
                  No products found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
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
