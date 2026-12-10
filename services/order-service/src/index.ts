import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import orderRoutes from "./routes/order.routes";

import { errorHandler }
  from "./middleware/error.middleware";
import { connectDatabase, pool } from "./db";

dotenv.config();

const app = express();

const PORT = Number(
  process.env.ORDER_PORT || 3002
);

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use("/orders", orderRoutes);
app.get("/", (_req, res) => {
  res.json({
    message: "Welcome to OrderFlow Order Service",
  });
});

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      service: "order-service",
      status: "healthy",
      database: "connected",
      timestamp: new Date().toISOString(),
    });

  } catch {
    res.status(503).json({
      service: "order-service",
      status: "unhealthy",
      database: "disconnected",
    });
  }
});
app.use(errorHandler);
async function startServer() {
  try {
    await connectDatabase();

    app.listen(PORT, "127.0.0.1", () => {
      console.log(
        `Order Service running on port ${PORT}`
      );
    });

  } catch (error) {
    console.error(
      "Failed to start Order Service:",
      error
    );

    process.exit(1);
  }
}

startServer();
