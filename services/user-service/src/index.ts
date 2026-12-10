
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.routes";
import userRoutes from "./routes/user.routes";
import { errorHandler }
  from "./middleware/error.middleware";
import { connectDatabase, pool } from "./db";

dotenv.config();

const app = express();

const PORT = Number(
  process.env.USER_PORT || 3003
);

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use("/auth", authRoutes);
app.use("/users", userRoutes);
app.get("/", (_req, res) => {
  res.json({
    message: "Welcome to OrderFlow User Service",
  });
});

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      service: "user-service",
      status: "healthy",
      database: "connected",
      timestamp: new Date().toISOString(),
    });

  } catch {
    res.status(503).json({
      service: "user-service",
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
        `User Service running on port ${PORT}`
      );
    });

  } catch (error) {
    console.error(
      "Failed to start User Service:",
      error
    );

    process.exit(1);
  }
}

startServer();
