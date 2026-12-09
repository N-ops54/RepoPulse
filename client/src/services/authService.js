// RepoPulse username/password + PIN authentication.
// Uses relative URLs so requests go through the Vite proxy (see vite.config.js).

async function request(path, { method = "GET", body } = {}) {
    const response = await fetch(path, {
        method,
        credentials: "include",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
    });

    let data = null;
    try {
        data = await response.json();
    } catch {
        // Non-JSON response (e.g. proxy error) - handled below.
    }

    if (!response.ok) {
        const error = new Error(
            data?.message || "Could not reach the RepoPulse server."
        );
        error.status = response.status;
        error.code = data?.code;
        throw error;
    }

    return data;
}

export async function getSession() {
    try {
        return await request("/api/auth/me");
    } catch (error) {
        if (error.status === 401) return { authenticated: false };
        throw error;
    }
}

export const loginWithPassword = (username, password) =>
    request("/api/auth/login", { method: "POST", body: { username, password } });

export const changePassword = (currentPassword, newPassword) =>
    request("/api/auth/change-password", {
        method: "PATCH",
        body: { currentPassword, newPassword },
    });

export const getPinStatus = () => request("/api/auth/pin/status");

export const setupPin = (pin) =>
    request("/api/auth/pin/setup", { method: "POST", body: { pin } });

export const loginWithPin = (pin) =>
    request("/api/auth/pin/login", { method: "POST", body: { pin } });

export const forgetDevicePin = () =>
    request("/api/auth/pin/forget", { method: "POST" });

export const logout = () => request("/api/auth/logout", { method: "POST" });
