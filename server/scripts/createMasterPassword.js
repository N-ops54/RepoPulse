
import crypto from "node:crypto";
import bcrypt from "bcrypt";
import pool from "../config/db.js";

async function initializeMasterPassword() {
    try {
        // Generate a secure temporary password
        const temporaryPassword = crypto
            .randomBytes(24)
            .toString("base64url");

        // Hash the password
        const passwordHash = await bcrypt.hash(temporaryPassword, 12);

        // Update the existing Master account only
        const result = await pool.query(
            `UPDATE users
             SET password_hash = $1,
                 must_change_password = TRUE
             WHERE user_id = 1
               AND role_id = 1
             RETURNING user_id, username, full_name`,
            [passwordHash]
        );

        if (result.rowCount !== 1) {
            throw new Error(
                "Master account not found. No account was updated."
            );
        }

        console.log("\nMaster account initialized successfully.");
        console.log("----------------------------------------");
        console.log("Name:", result.rows[0].full_name);
        console.log("Username:", result.rows[0].username);
        console.log("Temporary password:", temporaryPassword);
        console.log("----------------------------------------");
        console.log("Save this password securely.");
        console.log("You must change it after your first login.\n");

    } catch (error) {
        console.error("Master initialization failed:", error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

initializeMasterPassword();
