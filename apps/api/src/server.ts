import app from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./config/db.js";

const port = env.PORT;

async function startServer() {
  try {
    await pool.query("SELECT 1");
    console.log("PostgreSQL Neon is connected");
    return app.listen(port, () => {
      console.log(`PennyKu is listening on ${port}`);
    });
  } catch (err) {
    console.error("Failed to start server", err);
    process.exit(1);
  }
}

const server = await startServer();

function closeServer(): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((err) => {
      if (err) {
        reject(err);
        return;
      }
      resolve();
    });
  });
}

let isShuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`Received ${signal}. Starting graceful shutdown...`);

  const timeout = setTimeout(() => {
    console.log("Timeout reached. Forcefully shutdown");
    process.exit(1);
  }, 10_000);

  try {
    await closeServer();
    console.log("HTTP server closed.");

    await pool.end();
    console.log("Database connection closed.");

    clearTimeout(timeout);
    console.log("Graceful shutdown completed.");
    process.exit(0);
  } catch (err) {
    clearTimeout(timeout);
    console.error("Error during timeout:", err);
    process.exit(1);
  }
}

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
process.on("SIGINT", () => {
  void shutdown("SIGINT");
});
