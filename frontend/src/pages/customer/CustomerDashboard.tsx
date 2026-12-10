
import { Link } from "react-router-dom";
import { Boxes, ShoppingCart, ArrowRight } from "lucide-react";

import { useAuth } from "../../context/AuthContext";

export default function CustomerDashboard() {
  const { user } = useAuth();

  return (
    <div>
      <h1 className="text-3xl font-bold text-slate-900">
        Welcome, {user?.name}
      </h1>

      <p className="text-slate-500 mt-2">
        Browse products and manage your orders.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">

        <Link
          to="/customer/products"
          className="bg-white border border-slate-200 rounded-xl p-6 hover:shadow-md transition-shadow"
        >
          <Boxes className="text-indigo-600 mb-4" size={32} />

          <h2 className="text-xl font-semibold">
            Browse Products
          </h2>

          <p className="text-slate-500 mt-2">
            Explore available inventory and place orders.
          </p>

          <ArrowRight className="text-indigo-600 mt-4" size={20} />
        </Link>

        <Link
          to="/customer/orders"
          className="bg-white border border-slate-200 rounded-xl p-6 hover:shadow-md transition-shadow"
        >
          <ShoppingCart className="text-indigo-600 mb-4" size={32} />

          <h2 className="text-xl font-semibold">
            My Orders
          </h2>

          <p className="text-slate-500 mt-2">
            Track, confirm and manage your orders.
          </p>

          <ArrowRight className="text-indigo-600 mt-4" size={20} />
        </Link>

      </div>
    </div>
  );
}
