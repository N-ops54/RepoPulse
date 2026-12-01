
import "dotenv/config";
import pg from "pg";

const { Pool } = pg;

if (!process.env.DB_PASSWORD) {
    throw new Error("DB_PASSWORD is missing. Check server/.env");
}

const pool = new Pool({
    host: "localhost",
    port: 5432,
    database: "repopulse",
    user: "postgres",
    password: process.env.DB_PASSWORD,
});

pool.on("connect", () => {
    console.log("PostgreSQL connection established");
});

pool.on("error", (error) => {
    console.error("PostgreSQL pool error:", error.message);
});

export default pool;
