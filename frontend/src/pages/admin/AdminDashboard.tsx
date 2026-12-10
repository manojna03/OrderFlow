
import { Link } from "react-router-dom";

import {
  Boxes,
  ShoppingCart,
  Users,
  Activity,
  ArrowRight,
} from "lucide-react";

export default function AdminDashboard() {
  const sections = [
    {
      title: "Inventory",
      description: "Manage products and available stock.",
      path: "/admin/products",
      icon: Boxes,
    },
    {
      title: "Orders",
      description: "Monitor and manage customer orders.",
      path: "/admin/orders",
      icon: ShoppingCart,
    },
    {
      title: "Customers",
      description: "View registered customer accounts.",
      path: "/admin/customers",
      icon: Users,
    },
    {
      title: "System Monitoring",
      description: "Inspect service health and performance.",
      path: "/admin/monitoring",
      icon: Activity,
    },
  ];

  return (
    <div>
      <h1 className="text-3xl font-bold text-slate-900">
        Administration Overview
      </h1>

      <p className="text-slate-500 mt-2">
        Manage your distributed order and inventory system.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mt-8">

        {sections.map(({ title, description, path, icon: Icon }) => (
          <Link
            key={path}
            to={path}
            className="bg-white border border-slate-200 rounded-xl p-6 hover:shadow-md transition-shadow"
          >
            <div className="w-12 h-12 bg-indigo-50 rounded-lg flex items-center justify-center mb-5">
              <Icon className="text-indigo-600" size={24} />
            </div>

            <h2 className="text-lg font-semibold">{title}</h2>

            <p className="text-sm text-slate-500 mt-2">
              {description}
            </p>

            <ArrowRight className="text-indigo-600 mt-4" size={20} />
          </Link>
        ))}

      </div>
    </div>
  );
}
