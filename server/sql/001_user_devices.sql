-- Run once against the "repopulse" database:
--   psql -U postgres -d repopulse -f sql/001_user_devices.sql
--
-- One row per browser/device that has a PIN. The PIN only works together
-- with the device cookie, so a stolen PIN alone is useless.

CREATE TABLE IF NOT EXISTS user_devices (
    device_id       SERIAL PRIMARY KEY,
    user_id         INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    token_hash      TEXT NOT NULL UNIQUE,      -- SHA-256 of the device cookie value
    pin_hash        TEXT NOT NULL,             -- bcrypt hash of the 6-digit PIN
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_used_at    TIMESTAMPTZ,
    expires_at      TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_user_devices_user_id ON user_devices(user_id);
