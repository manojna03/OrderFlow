
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Package, Mail, Lock, ArrowRight } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../api/client";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const user = await login({ email, password });

      navigate(
        user.role === "ADMIN" ? "/admin" : "/customer",
        { replace: true }
      );
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
      <div className="w-full max-w-md">

        <div className="flex justify-center items-center gap-3 mb-8">
          <div className="bg-indigo-600 p-3 rounded-xl">
            <Package className="text-white" size={28} />
          </div>

          <h1 className="text-white text-3xl font-bold">
            OrderFlow
          </h1>
        </div>

        <div className="bg-white rounded-2xl p-8 shadow-xl">

          <h2 className="text-2xl font-bold text-slate-900">
            Welcome back
          </h2>

          <p className="text-slate-500 mt-2 mb-8">
            Sign in to manage your orders and inventory.
          </p>

          {error && (
            <div role="alert" className="bg-red-50 text-red-700 p-3 rounded-lg mb-5 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-2">
                Email address
              </label>

              <div className="relative">
                <Mail size={18} className="absolute left-3 top-3.5 text-slate-400" />

                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full border border-slate-300 rounded-lg py-3 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-2">
                Password
              </label>

              <div className="relative">
                <Lock size={18} className="absolute left-3 top-3.5 text-slate-400" />

                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full border border-slate-300 rounded-lg py-3 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg py-3 font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign in"}
              <ArrowRight size={18} />
            </button>

          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            Don't have an account?{" "}
            <Link to="/register" className="text-indigo-600 font-semibold">
              Create account
            </Link>
          </p>
        </div>

        <p className="text-center text-slate-400 text-xs mt-6">
          Distributed Order & Inventory Management System
        </p>

      </div>
    </div>
  );
}
