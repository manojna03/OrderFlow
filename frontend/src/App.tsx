
import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { useAuth } from "./context/AuthContext";

import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

import CustomerDashboard from "./pages/customer/CustomerDashboard";
import AdminDashboard from "./pages/admin/AdminDashboard";

import Products from "./pages/customer/Products";
import MyOrders from "./pages/customer/MyOrders";

import ManageProducts from "./pages/admin/ManageProducts";
import ManageOrders from "./pages/admin/ManageOrders";
import Customers from "./pages/admin/Customers";
import SystemMonitoring from "./pages/monitoring/SystemMonitoring";
function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading OrderFlow...
      </div>
    );
  }

  return (
    <Navigate
      to={
        !user
          ? "/login"
          : user.role === "ADMIN"
            ? "/admin"
            : "/customer"
      }
      replace
    />
  );
}


export default function App() {
  return (
    <Routes>

      <Route path="/" element={<HomeRedirect />} />

      <Route path="/login" element={<Login />} />

      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute allowedRoles={["CUSTOMER"]} />}>

        <Route path="/customer" element={<DashboardLayout />}>

          <Route index element={<CustomerDashboard />} />

          <Route path="products" element={<Products />} />

<Route path="orders" element={<MyOrders />} />

        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>

        <Route path="/admin" element={<DashboardLayout />}>

          <Route index element={<AdminDashboard />} />

          <Route path="products" element={<ManageProducts />} />

<Route path="orders" element={<ManageOrders />} />

<Route path="customers" element={<Customers />} />

          <Route
  path="monitoring"
  element={<SystemMonitoring />}
/>

        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />

    </Routes>
  );
}
