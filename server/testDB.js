
import pool from "./config/db.js";

try {
    const result = await pool.query("SELECT current_database()");
    console.log("Database connected:", result.rows[0].current_database);
} catch (error) {
    console.error("Database connection failed:", error.message);
} finally {
    await pool.end();
}
