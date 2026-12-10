
export interface ServiceHealth {
  name: string;
  status: "healthy" | "unhealthy" | "unavailable";
  responseTimeMs?: number | null;
}

export interface CacheMetrics {
  hits: number;
  misses: number;
  errors: number;
  writes: number;
  invalidations: number;
  totalRequests: number;
  hitRate: number;
  redisAvailable: boolean;
}

export interface StatusCount {
  status: string;
  count: number;
}

export interface DatabaseMetrics {
  orders: StatusCount[];

  inventory: {
    total_products: number;
    available_stock: string;
    reserved_stock: string;
  };

  outbox: StatusCount[];

  recovery: {
    intermediate_orders: number;
    retrying_orders: number;
    exhausted_orders: number;
  };

  workers: {
    notifications: number;
    audit_logs: number;
  };

  users: {
    total_users: number;
    customers: number;
    admins: number;
  };
}

export interface SystemMonitoringData {
  status: "healthy" | "degraded";
  timestamp: string;
  services: ServiceHealth[];
  infrastructure: ServiceHealth[];
  cache: CacheMetrics | null;
  database: DatabaseMetrics | null;
}
