
import { useQuery } from "@tanstack/react-query";

import {
  Activity,
  Server,
  Database,
  Zap,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Package,
  ShoppingCart,
  Users,
  Clock,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

import type { LucideIcon } from "lucide-react";

import { getSystemMonitoring } from "../../api/monitoring.api";
import { getErrorMessage } from "../../api/client";

import type {
  ServiceHealth,
} from "../../types/monitoring";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "#f59e0b",
  RESERVED: "#3b82f6",
  CONFIRMING: "#8b5cf6",
  CANCELLING: "#f97316",
  CONFIRMED: "#10b981",
  CANCELLED: "#94a3b8",
  FAILED: "#ef4444",
  PUBLISHED: "#10b981",
};

const number = (value: number | string) =>
  Number(value).toLocaleString("en-IN");

function MetricCard({
  title,
  value,
  icon: Icon,
  subtitle,
}: {
  title: string;
  value: string | number;
  icon: LucideIcon;
  subtitle?: string;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          {title}
        </p>

        <div className="bg-indigo-50 p-2.5 rounded-lg">
          <Icon size={20} className="text-indigo-600" />
        </div>
      </div>

      <p className="text-3xl font-bold text-slate-900 mt-3">
        {value}
      </p>

      {subtitle && (
        <p className="text-xs text-slate-500 mt-2">
          {subtitle}
        </p>
      )}
    </div>
  );
}

function HealthPanel({
  title,
  services,
}: {
  title: string;
  services: ServiceHealth[];
}) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6">
      <h2 className="text-lg font-semibold mb-5">
        {title}
      </h2>

      <div className="space-y-3">
        {services.map((service) => {
          const healthy = service.status === "healthy";

          return (
            <div
              key={service.name}
              className="flex items-center gap-3 border border-slate-100 rounded-lg p-4"
            >
              {healthy ? (
                <CheckCircle2
                  size={21}
                  className="text-emerald-600"
                />
              ) : (
                <AlertCircle
                  size={21}
                  className="text-red-600"
                />
              )}

              <div className="flex-1">
                <p className="font-medium text-sm">
                  {service.name}
                </p>

                {service.responseTimeMs != null && (
                  <p className="text-xs text-slate-500 mt-1">
                    Response: {service.responseTimeMs} ms
                  </p>
                )}
              </div>

              <span
                className={`text-xs font-semibold rounded-full px-3 py-1 ${
                  healthy
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {service.status.toUpperCase()}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default function SystemMonitoring() {
  const monitoringQuery = useQuery({
    queryKey: ["system-monitoring"],
    queryFn: getSystemMonitoring,
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
    retry: 1,
  });

  if (monitoringQuery.isPending) {
    return (
      <div className="p-10 text-center text-slate-500">
        <RefreshCw
          size={28}
          className="animate-spin mx-auto mb-4"
        />
        Loading system monitoring...
      </div>
    );
  }

  const data = monitoringQuery.data;

  if (!data) {
    return (
      <div className="bg-white border rounded-xl p-8">
        <h1 className="text-xl font-bold text-red-600">
          Monitoring unavailable
        </h1>

        <p className="text-slate-500 mt-3">
          {getErrorMessage(monitoringQuery.error)}
        </p>

        <button
          onClick={() => void monitoringQuery.refetch()}
          className="bg-indigo-600 text-white rounded-lg px-4 py-2 mt-5"
        >
          Retry
        </button>
      </div>
    );
  }

  const cache = data.cache;
  const db = data.database;

  const healthyServices = data.services.filter(
    (service) => service.status === "healthy"
  ).length;

  const healthyInfrastructure = data.infrastructure.filter(
    (service) => service.status === "healthy"
  ).length;

  const totalOrders = db?.orders.reduce(
    (sum, item) => sum + item.count,
    0
  );

  const outboxCount = (status: string) =>
    db
      ? db.outbox.find((item) => item.status === status)?.count ?? 0
      : "—";

  const systemHealthy =
    data.status === "healthy" &&
    !monitoringQuery.isError;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            System Monitoring
          </h1>

          <p className="text-slate-500 mt-2">
            Distributed infrastructure and application metrics.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${
              systemHealthy
                ? "bg-emerald-100 text-emerald-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            <Activity size={17} />

            {monitoringQuery.isError
              ? "STALE DATA"
              : data.status.toUpperCase()}
          </span>

          <button
            disabled={monitoringQuery.isFetching}
            onClick={() => void monitoringQuery.refetch()}
            className="flex items-center gap-2 bg-white border rounded-lg px-4 py-2 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={
                monitoringQuery.isFetching
                  ? "animate-spin"
                  : ""
              }
            />
            Refresh
          </button>
        </div>
      </div>

      <p className="text-xs text-slate-500">
        Last updated:{" "}
        {new Date(data.timestamp).toLocaleString("en-IN")}
        {" · "}Auto-refresh every 30 seconds
      </p>

      {monitoringQuery.isError && (
        <div role="alert" className="bg-amber-50 text-amber-800 p-4 rounded-lg">
          Refresh failed. Displaying the last successful snapshot.
        </div>
      )}

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <MetricCard
          title="Healthy Services"
          value={`${healthyServices}/${data.services.length}`}
          icon={Server}
        />

        <MetricCard
          title="Infrastructure"
          value={`${healthyInfrastructure}/${data.infrastructure.length}`}
          icon={Database}
        />

        <MetricCard
          title="Cache Hit Rate"
          value={cache ? `${cache.hitRate.toFixed(2)}%` : "—"}
          icon={Zap}
          subtitle="Inventory service process metrics"
        />

        <MetricCard
          title="Cache Requests"
          value={cache ? number(cache.totalRequests) : "—"}
          icon={Activity}
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <HealthPanel
          title="Microservices Health"
          services={data.services}
        />

        <HealthPanel
          title="Infrastructure Health"
          services={data.infrastructure}
        />
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-lg font-semibold mb-5">
          Redis Cache Performance
        </h2>

        {cache ? (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              ["Hits", cache.hits],
              ["Misses", cache.misses],
              ["Errors", cache.errors],
              ["Writes", cache.writes],
              ["Invalidations", cache.invalidations],
            ].map(([label, value]) => (
              <div
                key={label}
                className="bg-slate-50 rounded-lg p-4"
              >
                <p className="text-sm text-slate-500">
                  {label}
                </p>

                <p className="text-xl font-bold mt-2">
                  {number(value)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-amber-700">
            Cache metrics unavailable.
          </p>
        )}
      </section>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <MetricCard
          title="Total Orders"
          value={totalOrders ?? "—"}
          icon={ShoppingCart}
        />

        <MetricCard
          title="Total Products"
          value={db?.inventory.total_products ?? "—"}
          icon={Package}
        />

        <MetricCard
          title="Available Inventory"
          value={db ? number(db.inventory.available_stock) : "—"}
          icon={Database}
          subtitle={
            db
              ? `${number(db.inventory.reserved_stock)} reserved units`
              : undefined
          }
        />

        <MetricCard
          title="Registered Users"
          value={db?.users.total_users ?? "—"}
          icon={Users}
          subtitle={
            db
              ? `${db.users.customers} customers · ${db.users.admins} admins`
              : undefined
          }
        />
      </div>

      {!db && (
        <div className="bg-amber-50 text-amber-800 p-4 rounded-lg">
          Database statistics are temporarily unavailable.
        </div>
      )}

      {db && (
        <div className="grid xl:grid-cols-2 gap-5">
          <section className="bg-white border border-slate-200 rounded-xl p-6 min-w-0">
            <h2 className="text-lg font-semibold mb-5">
              Order Status Distribution
            </h2>

            {db.orders.length > 0 ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={db.orders}
                      dataKey="count"
                      nameKey="status"
                      innerRadius={65}
                      outerRadius={95}
                      paddingAngle={3}
                    >
                      {db.orders.map((item) => (
                        <Cell
                          key={item.status}
                          fill={
                            STATUS_COLORS[item.status] ??
                            "#64748b"
                          }
                        />
                      ))}
                    </Pie>

                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-slate-500">
                No orders recorded.
              </p>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6 min-w-0">
            <h2 className="text-lg font-semibold mb-5">
              Transactional Outbox
            </h2>

            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={["PUBLISHED", "PENDING", "FAILED"].map(
                    (status) => ({
                      status,
                      count: outboxCount(status),
                    })
                  )}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis dataKey="status" fontSize={11} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />

                  <Bar dataKey="count" radius={[5, 5, 0, 0]}>
                    {["PUBLISHED", "PENDING", "FAILED"].map(
                      (status) => (
                        <Cell
                          key={status}
                          fill={STATUS_COLORS[status]}
                        />
                      )
                    )}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-5">
          <Clock size={20} className="text-indigo-600" />

          <h2 className="text-lg font-semibold">
            Distributed Failure Recovery
          </h2>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          {[
            {
              title: "Intermediate Orders",
              value: db?.recovery.intermediate_orders,
            },
            {
              title: "Retrying Orders",
              value: db?.recovery.retrying_orders,
            },
            {
              title: "Exhausted Orders",
              value: db?.recovery.exhausted_orders,
            },
          ].map((item) => (
            <div
              key={item.title}
              className="bg-slate-50 rounded-lg p-5"
            >
              <p className="text-sm text-slate-500">
                {item.title}
              </p>

              <p
                className={`text-3xl font-bold mt-3 ${
                  item.value === undefined
                    ? "text-slate-500"
                    : item.value === 0
                      ? "text-emerald-600"
                      : "text-amber-600"
                }`}
              >
                {item.value ?? "—"}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-lg font-semibold mb-5">
          Event Processing Records
        </h2>

        <div className="grid sm:grid-cols-3 gap-5">
          <MetricCard
            title="Published Events"
            value={outboxCount("PUBLISHED")}
            icon={Activity}
          />

          <MetricCard
            title="Notification Records"
            value={db?.workers.notifications ?? "—"}
            icon={CheckCircle2}
          />

          <MetricCard
            title="Audit Log Records"
            value={db?.workers.audit_logs ?? "—"}
            icon={Database}
          />
        </div>

        <p className="text-xs text-slate-500 mt-4">
          Record counts represent stored processing results,
          not live worker health.
        </p>
      </section>
    </div>
  );
}
