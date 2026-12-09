
import bcrypt from "bcrypt";
import pool from "../config/db.js";

export async function login(req, res) {
    try {
        const { username, password } = req.body;

        if (
            typeof username !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Username and password are required."
            });
        }

        // TEMPORARY DIAGNOSTICS: identify the database used by login.
        const dbCheck = await pool.query(
            "SELECT current_database() AS db, current_user AS db_user"
        );

        console.log("LOGIN DATABASE:", dbCheck.rows[0]);

        const result = await pool.query(
            `SELECT
                u.user_id,
                u.username,
                u.email,
                u.full_name,
                u.password_hash,
                u.role_id,
                r.role_name,
                u.is_active,
                u.must_change_password
             FROM users u
             JOIN roles r ON r.role_id = u.role_id
             WHERE LOWER(u.username) = LOWER($1)
                OR LOWER(u.email) = LOWER($1)
             LIMIT 1`,
            [username.trim()]
        );

        const user = result.rows[0];

        // TEMPORARY DIAGNOSTICS: never log passwords or hashes.
        console.log("LOGIN USER FOUND:", !!user);
        console.log("LOGIN HASH PRESENT:", !!user?.password_hash);
        console.log("LOGIN ACCOUNT ACTIVE:", user?.is_active);

        if (!user || !user.password_hash) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password."
            });
        }

        if (!user.is_active) {
            return res.status(403).json({
                success: false,
                message: "This account is inactive."
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            user.password_hash
        );

        console.log("LOGIN PASSWORD MATCH:", passwordMatches);

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password."
            });
        }

        // Preserve the GitHub OAuth session during RepoPulse login.
        const githubSession = req.session.github;

        req.session.regenerate((error) => {
            if (error) {
                console.error("Session regeneration error:", error.message);

                return res.status(500).json({
                    success: false,
                    message: "Could not create login session."
                });
            }

            if (githubSession) {
                req.session.github = githubSession;
            }

            req.session.user = {
                userId: user.user_id,
                username: user.username,
                email: user.email,
                fullName: user.full_name,
                roleId: user.role_id,
                role: user.role_name,
                mustChangePassword: user.must_change_password
            };

            req.session.save((saveError) => {
                if (saveError) {
                    console.error("Session save error:", saveError.message);

                    return res.status(500).json({
                        success: false,
                        message: "Could not save login session."
                    });
                }

                return res.json({
                    success: true,
                    user: req.session.user
                });
            });
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Login failed."
        });
    }
}

export function getCurrentUser(req, res) {
    if (!req.session.user) {
        return res.status(401).json({
            authenticated: false
        });
    }

    return res.json({
        authenticated: true,
        user: req.session.user
    });
}

export async function changePassword(req, res) {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: "Please log in first."
            });
        }

        const { currentPassword, newPassword } = req.body;

        if (
            typeof currentPassword !== "string" ||
            typeof newPassword !== "string" ||
            !currentPassword ||
            !newPassword
        ) {
            return res.status(400).json({
                success: false,
                message: "Current password and new password are required."
            });
        }

        if (newPassword.length < 12) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 12 characters long."
            });
        }

        if (Buffer.byteLength(newPassword, "utf8") > 72) {
            return res.status(400).json({
                success: false,
                message: "New password must not exceed 72 UTF-8 bytes."
            });
        }

        const userId = req.session.user.userId;

        const result = await pool.query(
            `SELECT password_hash, is_active
             FROM users
             WHERE user_id = $1`,
            [userId]
        );

        const user = result.rows[0];

        if (!user || !user.is_active || !user.password_hash) {
            return res.status(401).json({
                success: false,
                message: "Your account could not be verified."
            });
        }

        const passwordMatches = await bcrypt.compare(
            currentPassword,
            user.password_hash
        );

        if (!passwordMatches) {
            return res.status(400).json({
                success: false,
                message: "Current password is incorrect."
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                success: false,
                message: "New password must differ from the current password."
            });
        }

        const newPasswordHash = await bcrypt.hash(newPassword, 12);

        await pool.query(
            `UPDATE users
             SET password_hash = $1,
                 must_change_password = FALSE
             WHERE user_id = $2`,
            [newPasswordHash, userId]
        );

        req.session.user.mustChangePassword = false;

        req.session.save((saveError) => {
            if (saveError) {
                console.error("Password session update error:", saveError.message);

                return res.status(500).json({
                    success: false,
                    message: "Password changed, but session update failed. Please log in again."
                });
            }

            return res.json({
                success: true,
                message: "Password changed successfully.",
                user: req.session.user
            });
        });

    } catch (error) {
        console.error("Change password error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not change password."
        });
    }
}

export function logout(req, res) {
    // Log out of RepoPulse without destroying GitHub OAuth session.
    delete req.session.user;

    req.session.save((error) => {
        if (error) {
            console.error("Logout error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Logout failed."
            });
        }

        return res.json({
            success: true,
            message: "Logged out of RepoPulse successfully."
        });
    });
}
