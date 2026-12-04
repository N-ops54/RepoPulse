
import bcrypt from "bcrypt";
import pool from "../config/db.js";

export async function login(req, res) {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: "Username and password are required."
            });
        }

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

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password."
            });
        }

        req.session.regenerate((error) => {
            if (error) {
                return res.status(500).json({
                    success: false,
                    message: "Could not create login session."
                });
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

        res.status(500).json({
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

export function logout(req, res) {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                success: false,
                message: "Logout failed."
            });
        }

        res.clearCookie("repopulse.sid");

        return res.json({
            success: true,
            message: "Logged out successfully."
        });
    });
}
