const { Pool } = require("pg");

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is required. Add your Neon PostgreSQL connection string to backend/.env.",
  );
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl:
    process.env.NODE_ENV === "production"
      ? { rejectUnauthorized: false }
      : undefined,
  max: Number(process.env.DB_POOL_MAX || 10),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

pool.on("error", (error) =>
  console.error("Unexpected database pool error:", error),
);
pool
  .query("SELECT 1")
  .then(() => console.log("PostgreSQL database connected"))
  .catch((error) =>
    console.error("Database connection failed:", error.message),
  );

module.exports = pool;
