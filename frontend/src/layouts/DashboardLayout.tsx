
import { useState } from "react";

import {
  Outlet,
  NavLink,
  useNavigate,
} from "react-router-dom";

import {
  Package,
  LayoutDashboard,
  ShoppingCart,
  Boxes,
  Users,
  Activity,
  LogOut,
  Menu,
  X,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function DashboardLayout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const customerLinks = [
    { label: "Overview", path: "/customer", icon: LayoutDashboard },
    { label: "Browse Products", path: "/customer/products", icon: Boxes },
    { label: "My Orders", path: "/customer/orders", icon: ShoppingCart },
  ];

  const adminLinks = [
    { label: "Overview", path: "/admin", icon: LayoutDashboard },
    { label: "Products", path: "/admin/products", icon: Boxes },
    { label: "Orders", path: "/admin/orders", icon: ShoppingCart },
    { label: "Customers", path: "/admin/customers", icon: Users },
    { label: "System Monitoring", path: "/admin/monitoring", icon: Activity },
  ];

  const links = isAdmin ? adminLinks : customerLinks;

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-slate-50">

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 z-40 w-64 bg-slate-950 text-white flex flex-col transition-transform ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >

        <div className="h-20 flex items-center gap-3 px-6 border-b border-slate-800">
          <Package className="text-indigo-400" size={28} />

          <span className="text-xl font-bold">
            OrderFlow
          </span>

          <button
            aria-label="Close menu"
            className="lg:hidden ml-auto"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-6 pt-8 pb-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
          {isAdmin ? "Administration" : "Customer workspace"}
        </div>

        <nav className="flex-1 px-3 space-y-1">
          {links.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-colors ${
                  isActive
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-3 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg"
          >
            <LogOut size={19} />
            Sign out
          </button>
        </div>

      </aside>

      <div className="lg:ml-64">

        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-5 lg:px-8">

          <div className="flex items-center gap-4">
            <button
              aria-label="Open menu"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={24} />
            </button>

            <h2 className="font-semibold text-slate-800">
              {isAdmin ? "Admin Dashboard" : "Customer Dashboard"}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold">{user?.name}</p>
              <p className="text-xs text-slate-500">{user?.role}</p>
            </div>

            <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
              {user?.name.charAt(0).toUpperCase()}
            </div>
          </div>

        </header>

        <main className="p-5 lg:p-8">
          <Outlet />
        </main>

      </div>
    </div>
  );
}
