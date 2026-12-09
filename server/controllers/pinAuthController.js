import crypto from "node:crypto";
import bcrypt from "bcrypt";
import pool from "../config/db.js";

const DEVICE_COOKIE = "repopulse.device";
const DEVICE_LIFETIME_MS = 90 * 24 * 60 * 60 * 1000; // 90 days
const PIN_LENGTH = 6;
const MAX_PIN_ATTEMPTS = 5;

/* ---------- helpers ---------- */

function cookieOptions() {
    return {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
    };
}

function readCookie(req, name) {
    const header = req.headers.cookie;
    if (!header) return null;

    for (const part of header.split(";")) {
        const index = part.indexOf("=");
        if (index === -1) continue;

        if (part.slice(0, index).trim() === name) {
            try {
                return decodeURIComponent(part.slice(index + 1).trim());
            } catch {
                return null;
            }
        }
    }
    return null;
}

const hashToken = (token) =>
    crypto.createHash("sha256").update(token).digest("hex");

function pinProblem(pin) {
    if (typeof pin !== "string" || !new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin)) {
        return `PIN must be exactly ${PIN_LENGTH} digits.`;
    }

    const digits = [...pin].map(Number);
    const allSame = digits.every((d) => d === digits[0]);
    const steps = digits.slice(1).map((d, i) => d - digits[i]);
    const runUp = steps.every((s) => s === 1);
    const runDown = steps.every((s) => s === -1);

    if (allSame || runUp || runDown) {
        return "Choose a PIN that is not a repeated or sequential number.";
    }
    return null;
}

const regenerateSession = (req) =>
    new Promise((resolve, reject) =>
        req.session.regenerate((e) => (e ? reject(e) : resolve()))
    );

const saveSession = (req) =>
    new Promise((resolve, reject) =>
        req.session.save((e) => (e ? reject(e) : resolve()))
    );

async function findDevice(req) {
    const token = readCookie(req, DEVICE_COOKIE);
    if (!token) return null;

    const result = await pool.query(
        `SELECT d.device_id, d.user_id, d.pin_hash,
                u.username, u.email, u.full_name, u.role_id,
                u.is_active, u.must_change_password, r.role_name
         FROM user_devices d
         JOIN users u ON u.user_id = d.user_id
         JOIN roles r ON r.role_id = u.role_id
         WHERE d.token_hash = $1 AND d.expires_at > NOW()`,
        [hashToken(token)]
    );

    return result.rows[0] || null;
}

async function removeDevice(deviceId) {
    await pool.query("DELETE FROM user_devices WHERE device_id = $1", [deviceId]);
}

/* ---------- handlers ---------- */

// GET /api/auth/pin/status  ->  does this browser have a PIN?
export async function getPinStatus(req, res) {
    try {
        const device = await findDevice(req);

        if (!device || !device.is_active) {
            return res.json({ hasPin: false });
        }

        return res.json({
            hasPin: true,
            username: device.username,
            fullName: device.full_name,
        });
    } catch (error) {
        console.error("PIN status error:", error.message);
        return res.status(500).json({ message: "Could not check PIN status." });
    }
}

// POST /api/auth/pin/setup  { pin }  (requires a password login first)
export async function setupPin(req, res) {
    try {
        if (!req.session?.user) {
            return res.status(401).json({ message: "Please log in first." });
        }

        const problem = pinProblem(req.body?.pin);
        if (problem) {
            return res.status(400).json({ message: problem });
        }

        const userId = req.session.user.userId;

        const account = await pool.query(
            `SELECT is_active, must_change_password FROM users WHERE user_id = $1`,
            [userId]
        );

        if (!account.rows[0]?.is_active) {
            return res.status(403).json({ message: "This account is inactive." });
        }

        if (account.rows[0].must_change_password) {
            return res.status(403).json({
                message: "Change your temporary password before creating a PIN.",
            });
        }

        // Replace any PIN already registered for this browser.
        const oldToken = readCookie(req, DEVICE_COOKIE);
        if (oldToken) {
            await pool.query("DELETE FROM user_devices WHERE token_hash = $1", [
                hashToken(oldToken),
            ]);
        }

        const token = crypto.randomBytes(32).toString("base64url");
        const pinHash = await bcrypt.hash(req.body.pin, 12);

        await pool.query(
            `INSERT INTO user_devices (user_id, token_hash, pin_hash, expires_at)
             VALUES ($1, $2, $3, NOW() + ($4 || ' milliseconds')::interval)`,
            [userId, hashToken(token), pinHash, String(DEVICE_LIFETIME_MS)]
        );

        res.cookie(DEVICE_COOKIE, token, {
            ...cookieOptions(),
            maxAge: DEVICE_LIFETIME_MS,
        });

        return res.json({ success: true, message: "PIN saved for this device." });
    } catch (error) {
        console.error("PIN setup error:", error.message);
        return res.status(500).json({ message: "Could not save PIN." });
    }
}

// POST /api/auth/pin/login  { pin }
export async function loginWithPin(req, res) {
    try {
        const pin = req.body?.pin;

        if (typeof pin !== "string" || !new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin)) {
            return res.status(400).json({
                code: "INVALID_PIN",
                message: `Enter your ${PIN_LENGTH}-digit PIN.`,
            });
        }

        const device = await findDevice(req);

        if (!device) {
            res.clearCookie(DEVICE_COOKIE, cookieOptions());
            return res.status(401).json({
                code: "NO_DEVICE",
                message: "No PIN is set up on this device. Sign in with your password.",
            });
        }

        if (!device.is_active) {
            return res.status(403).json({ message: "This account is inactive." });
        }

        // Count the attempt BEFORE checking it, so parallel guesses can't
        // get more than MAX_PIN_ATTEMPTS tries in total.
        const attempt = await pool.query(
            `UPDATE user_devices
             SET failed_attempts = failed_attempts + 1
             WHERE device_id = $1
             RETURNING failed_attempts`,
            [device.device_id]
        );
        const attempts = attempt.rows[0]?.failed_attempts ?? MAX_PIN_ATTEMPTS;

        if (attempts > MAX_PIN_ATTEMPTS) {
            await removeDevice(device.device_id);
            res.clearCookie(DEVICE_COOKIE, cookieOptions());
            return res.status(401).json({
                code: "PIN_LOCKED",
                message: "Too many wrong PINs. Sign in with your password.",
            });
        }

        const matches = await bcrypt.compare(pin, device.pin_hash);

        if (!matches) {
            if (attempts >= MAX_PIN_ATTEMPTS) {
                await removeDevice(device.device_id);
                res.clearCookie(DEVICE_COOKIE, cookieOptions());
                return res.status(401).json({
                    code: "PIN_LOCKED",
                    message: "Too many wrong PINs. Sign in with your password.",
                });
            }

            const left = MAX_PIN_ATTEMPTS - attempts;
            return res.status(401).json({
                code: "INVALID_PIN",
                attemptsLeft: left,
                message: `Wrong PIN. ${left} ${left === 1 ? "try" : "tries"} left.`,
            });
        }

        await pool.query(
            `UPDATE user_devices
             SET failed_attempts = 0,
                 last_used_at = NOW(),
                 expires_at = NOW() + ($2 || ' milliseconds')::interval
             WHERE device_id = $1`,
            [device.device_id, String(DEVICE_LIFETIME_MS)]
        );

        // Same session shape as the password login.
        const githubSession = req.session.github;
        await regenerateSession(req);
        if (githubSession) req.session.github = githubSession;

        req.session.user = {
            userId: device.user_id,
            username: device.username,
            email: device.email,
            fullName: device.full_name,
            roleId: device.role_id,
            role: device.role_name,
            mustChangePassword: device.must_change_password,
        };

        await saveSession(req);

        // Keep the device cookie alive for another 90 days.
        res.cookie(DEVICE_COOKIE, readCookie(req, DEVICE_COOKIE), {
            ...cookieOptions(),
            maxAge: DEVICE_LIFETIME_MS,
        });

        return res.json({ success: true, user: req.session.user });
    } catch (error) {
        console.error("PIN login error:", error.message);
        return res.status(500).json({ message: "PIN login failed." });
    }
}

// POST /api/auth/pin/forget  -> remove the PIN from this browser
export async function forgetPin(req, res) {
    try {
        const token = readCookie(req, DEVICE_COOKIE);

        if (token) {
            await pool.query("DELETE FROM user_devices WHERE token_hash = $1", [
                hashToken(token),
            ]);
        }

        res.clearCookie(DEVICE_COOKIE, cookieOptions());
        return res.json({ success: true });
    } catch (error) {
        console.error("PIN forget error:", error.message);
        return res.status(500).json({ message: "Could not remove PIN." });
    }
}
