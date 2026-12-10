
import dotenv from "dotenv";
import { Pool } from "pg";
import amqp from "amqplib";

import {
  isRedisAvailable,
} from "../../../shared/cache/redis";

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 2,
  connectionTimeoutMillis: 2000,
  idleTimeoutMillis: 10000,
  statement_timeout: 3000,
  query_timeout: 4000,
});

pool.on("error", (error) => {
  console.error("Monitoring database error:", error.message);
});

const INVENTORY_URL =
  process.env.INVENTORY_SERVICE_URL ||
  "http://127.0.0.1:3001";

const ORDER_URL =
  process.env.ORDER_SERVICE_URL ||
  "http://127.0.0.1:3002";

const USER_URL =
  process.env.USER_SERVICE_URL ||
  "http://127.0.0.1:3003";

async function checkService(
  name: string,
  url: string
) {
  const start = performance.now();

  try {
    const response = await fetch(`${url}/health`, {
      signal: AbortSignal.timeout(3000),
    });

    const data = await response.json();

    return {
      name,
      status:
        response.ok && data.status === "healthy"
          ? "healthy"
          : "unhealthy",
      responseTimeMs: Math.round(
        performance.now() - start
      ),
    };
  } catch {
    return {
      name,
      status: "unavailable",
      responseTimeMs: null,
    };
  }
}

async function checkPostgres() {
  try {
    await pool.query("SELECT 1");

    return {
      name: "PostgreSQL",
      status: "healthy",
    };
  } catch {
    return {
      name: "PostgreSQL",
      status: "unavailable",
    };
  }
}

async function checkRabbitMQ() {
  try {
    const url = process.env.RABBITMQ_URL;

    if (!url) {
      throw new Error("Missing RabbitMQ configuration");
    }

    const connection = await amqp.connect(url, {
      timeout: 3000,
    });

    connection.on("error", () => {
      // Connection errors must not crash the gateway.
    });

    await connection.close();

    return {
      name: "RabbitMQ",
      status: "healthy",
    };
  } catch {
    return {
      name: "RabbitMQ",
      status: "unavailable",
    };
  }
}

async function getCacheMetrics() {
  try {
    const response = await fetch(
      `${INVENTORY_URL}/metrics/cache`,
      {
        signal: AbortSignal.timeout(3000),
      }
    );

    if (!response.ok) {
      return null;
    }

    const result = await response.json();

    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

async function getDatabaseMetrics() {
  try {
    const [
      orders,
      inventory,
      outbox,
      recovery,
      workers,
      users,
    ] = await Promise.all([
      pool.query(`
        SELECT
          status,
          COUNT(*)::int AS count
        FROM orders.orders
        GROUP BY status
        ORDER BY status
      `),

      pool.query(`
        SELECT
          COUNT(*)::int AS total_products,
          COALESCE(SUM(available_stock), 0)::text
            AS available_stock,
          COALESCE(SUM(reserved_stock), 0)::text
            AS reserved_stock
        FROM inventory.products
      `),

      pool.query(`
        SELECT
          status,
          COUNT(*)::int AS count
        FROM orders.outbox_events
        GROUP BY status
        ORDER BY status
      `),

      pool.query(`
        SELECT
          COUNT(*) FILTER (
            WHERE status IN (
              'PENDING',
              'CONFIRMING',
              'CANCELLING'
            )
          )::int AS intermediate_orders,

          COUNT(*) FILTER (
            WHERE recovery_attempts > 0
              AND recovery_exhausted = FALSE
              AND status IN (
                'PENDING',
                'CONFIRMING',
                'CANCELLING'
              )
          )::int AS retrying_orders,

          COUNT(*) FILTER (
            WHERE recovery_exhausted = TRUE
          )::int AS exhausted_orders

        FROM orders.orders
      `),

      pool.query(`
        SELECT
          (
            SELECT COUNT(*)::int
            FROM workers.notifications
          ) AS notifications,

          (
            SELECT COUNT(*)::int
            FROM workers.audit_logs
          ) AS audit_logs
      `),

      pool.query(`
        SELECT
          COUNT(*)::int AS total_users,

          COUNT(*) FILTER (
            WHERE role = 'CUSTOMER'
          )::int AS customers,

          COUNT(*) FILTER (
            WHERE role = 'ADMIN'
          )::int AS admins

        FROM users.users
      `),
    ]);

    return {
      orders: orders.rows,
      inventory: inventory.rows[0],
      outbox: outbox.rows,
      recovery: recovery.rows[0],
      workers: workers.rows[0],
      users: users.rows[0],
    };
  } catch (error) {
    console.error("Monitoring metrics unavailable:", error);
    return null;
  }
}

export async function getSystemMonitoring() {
  const [
    inventoryService,
    orderService,
    userService,
    postgres,
    rabbitmq,
    cache,
    database,
  ] = await Promise.all([
    checkService("Inventory Service", INVENTORY_URL),
    checkService("Order Service", ORDER_URL),
    checkService("User Service", USER_URL),
    checkPostgres(),
    checkRabbitMQ(),
    getCacheMetrics(),
    getDatabaseMetrics(),
  ]);

  const services = [
    {
      name: "API Gateway",
      status: "healthy",
      responseTimeMs: null,
    },
    inventoryService,
    orderService,
    userService,
  ];

  const infrastructure = [
    postgres,
    {
      name: "Redis",
      status: isRedisAvailable()
        ? "healthy"
        : "unavailable",
    },
    rabbitmq,
  ];

  const healthy =
    [...services, ...infrastructure].every(
      (service) => service.status === "healthy"
    ) &&
    cache !== null &&
    database !== null;

  return {
    status: healthy ? "healthy" : "degraded",
    timestamp: new Date().toISOString(),
    services,
    infrastructure,
    cache,
    database,
  };
}
