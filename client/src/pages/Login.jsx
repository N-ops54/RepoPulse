import { useEffect, useRef, useState } from "react";

import {
    changePassword,
    forgetDevicePin,
    getPinStatus,
    loginWithPassword,
    loginWithPin,
    setupPin,
} from "../services/authService";

import "./Login.css";

const PIN_LENGTH = 6;
const MIN_PASSWORD_LENGTH = 12;

/* Six cells, one real (invisible) input on top: paste, backspace and
   mobile numeric keyboards all work natively. */
function PinInput({ value, onChange, onComplete, disabled, invalid, label }) {
    const inputRef = useRef(null);
    const [focused, setFocused] = useState(false);

    useEffect(() => {
        if (!disabled) inputRef.current?.focus();
    }, [disabled]);

    function handleChange(event) {
        const digits = event.target.value
            .replace(/\D/g, "")
            .slice(0, PIN_LENGTH);

        onChange(digits);

        if (digits.length === PIN_LENGTH) onComplete?.(digits);
    }

    const activeIndex = Math.min(value.length, PIN_LENGTH - 1);

    return (
        <div
            className={`pin ${invalid ? "is-invalid" : ""}`}
            onClick={() => inputRef.current?.focus()}
        >
            <div className="pin-cells" aria-hidden="true">
                {Array.from({ length: PIN_LENGTH }, (_, index) => (
                    <span
                        key={index}
                        className={[
                            "pin-cell",
                            index < value.length ? "is-filled" : "",
                            focused && index === activeIndex ? "is-active" : "",
                        ].join(" ")}
                    >
                        {index < value.length ? "•" : ""}
                    </span>
                ))}
            </div>

            <input
                ref={inputRef}
                className="pin-field"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                maxLength={PIN_LENGTH}
                value={value}
                disabled={disabled}
                aria-label={label}
                onChange={handleChange}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
            />
        </div>
    );
}

function Login({ onAuthenticated, resumeUser = null }) {
    // loading | pin | password | newPassword | createPin
    const [step, setStep] = useState(resumeUser ? "newPassword" : "loading");
    const [pinStatus, setPinStatus] = useState({ hasPin: false });
    const [user, setUser] = useState(resumeUser);

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [pin, setPin] = useState("");
    const [firstPin, setFirstPin] = useState("");
    const [pinStage, setPinStage] = useState("enter"); // enter | confirm

    const [error, setError] = useState("");
    const [pinInvalid, setPinInvalid] = useState(false);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (resumeUser) return;

        let active = true;

        getPinStatus()
            .then((status) => {
                if (!active) return;
                setPinStatus(status);
                setStep(status.hasPin ? "pin" : "password");
            })
            .catch(() => {
                if (!active) return;
                setStep("password");
                setError("Cannot reach the RepoPulse server. Is the backend running?");
            });

        return () => {
            active = false;
        };
    }, [resumeUser]);

    function goTo(nextStep) {
        setError("");
        setPin("");
        setPinInvalid(false);
        setStep(nextStep);
    }

    /* ---- password sign in ---- */

    async function handlePasswordSubmit(event) {
        event.preventDefault();
        setError("");
        setBusy(true);

        try {
            const data = await loginWithPassword(username.trim(), password);
            setUser(data.user);

            if (data.user.mustChangePassword) {
                goTo("newPassword");
                return;
            }

            const alreadyHasPin =
                pinStatus.hasPin &&
                pinStatus.username?.toLowerCase() === data.user.username.toLowerCase();

            if (alreadyHasPin) {
                onAuthenticated(data.user);
            } else {
                setPassword("");
                goTo("createPin");
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    /* ---- forced password change ---- */

    async function handleNewPasswordSubmit(event) {
        event.preventDefault();
        setError("");

        if (newPassword.length < MIN_PASSWORD_LENGTH) {
            return setError(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
        }
        if (new TextEncoder().encode(newPassword).length > 72) {
            return setError("Password can be at most 72 bytes long.");
        }
        if (newPassword !== confirmPassword) {
            return setError("The two passwords do not match.");
        }

        setBusy(true);

        try {
            await changePassword(password, newPassword);
            setUser({ ...user, mustChangePassword: false });
            setPassword("");
            setNewPassword("");
            setConfirmPassword("");
            goTo("createPin");
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    /* ---- sign in with PIN ---- */

    async function handlePinLogin(value) {
        setError("");
        setBusy(true);

        try {
            const data = await loginWithPin(value);
            onAuthenticated(data.user);
        } catch (err) {
            if (err.code === "PIN_LOCKED" || err.code === "NO_DEVICE") {
                setPinStatus({ hasPin: false });
                goTo("password");
                setError(err.message);
            } else {
                setPin("");
                setPinInvalid(true);
                setError(err.message);
            }
        } finally {
            setBusy(false);
        }
    }

    async function handleRemovePin() {
        try {
            await forgetDevicePin();
        } catch {
            // Even if this fails, fall back to the password form.
        }
        setPinStatus({ hasPin: false });
        goTo("password");
    }

    /* ---- create a PIN ---- */

    async function handlePinCreate(value) {
        setError("");

        if (pinStage === "enter") {
            setFirstPin(value);
            setPin("");
            setPinStage("confirm");
            return;
        }

        if (value !== firstPin) {
            setPin("");
            setFirstPin("");
            setPinStage("enter");
            setPinInvalid(true);
            return setError("The PINs did not match. Enter a new PIN.");
        }

        setBusy(true);

        try {
            await setupPin(value);
            onAuthenticated(user);
        } catch (err) {
            setPin("");
            setFirstPin("");
            setPinStage("enter");
            setPinInvalid(true);
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    /* ---- render ---- */

    const header = (title, subtitle) => (
        <>
            <div className="login-brand">
                <div className="brand-icon">R</div>
                <span>RepoPulse</span>
            </div>
            <h1 className="login-title">{title}</h1>
            {subtitle && <p className="login-subtitle">{subtitle}</p>}
        </>
    );

    const errorLine = error && (
        <p className="login-error" role="alert">
            {error}
        </p>
    );

    return (
        <main className="login-page">
            <section className="login-card">
                {step === "loading" && <p className="login-subtitle">Loading…</p>}

                {step === "pin" && (
                    <>
                        {header(
                            `Welcome back, ${pinStatus.fullName || pinStatus.username}`,
                            `Enter your ${PIN_LENGTH}-digit PIN.`
                        )}

                        <PinInput
                            label="PIN"
                            value={pin}
                            invalid={pinInvalid}
                            disabled={busy}
                            onChange={(v) => {
                                setPin(v);
                                setPinInvalid(false);
                            }}
                            onComplete={handlePinLogin}
                        />

                        {errorLine}

                        <div className="login-links">
                            <button type="button" onClick={() => goTo("password")}>
                                Use password instead
                            </button>
                            <button type="button" onClick={handleRemovePin}>
                                Remove PIN from this device
                            </button>
                        </div>
                    </>
                )}

                {step === "password" && (
                    <form onSubmit={handlePasswordSubmit}>
                        {header("Sign in to RepoPulse")}

                        <label className="login-label" htmlFor="login-username">
                            Username or email
                        </label>
                        <input
                            id="login-username"
                            className="login-input"
                            type="text"
                            autoComplete="username"
                            autoFocus
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />

                        <label className="login-label" htmlFor="login-password">
                            Password
                        </label>
                        <input
                            id="login-password"
                            className="login-input"
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />

                        {errorLine}

                        <button className="login-button" type="submit" disabled={busy}>
                            {busy ? "Signing in…" : "Sign in"}
                        </button>

                        {pinStatus.hasPin && (
                            <div className="login-links">
                                <button type="button" onClick={() => goTo("pin")}>
                                    Use PIN instead
                                </button>
                            </div>
                        )}
                    </form>
                )}

                {step === "newPassword" && (
                    <form onSubmit={handleNewPasswordSubmit}>
                        {header(
                            "Choose a new password",
                            `Your account uses a temporary password. Pick one with at least ${MIN_PASSWORD_LENGTH} characters.`
                        )}

                        {!password && (
                            <>
                                <label className="login-label" htmlFor="login-current">
                                    Temporary password
                                </label>
                                <input
                                    id="login-current"
                                    className="login-input"
                                    type="password"
                                    autoComplete="current-password"
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </>
                        )}

                        <label className="login-label" htmlFor="login-new">
                            New password
                        </label>
                        <input
                            id="login-new"
                            className="login-input"
                            type="password"
                            autoComplete="new-password"
                            autoFocus
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            required
                        />

                        <label className="login-label" htmlFor="login-confirm">
                            Confirm new password
                        </label>
                        <input
                            id="login-confirm"
                            className="login-input"
                            type="password"
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                        />

                        {errorLine}

                        <button className="login-button" type="submit" disabled={busy}>
                            {busy ? "Saving…" : "Save password"}
                        </button>
                    </form>
                )}

                {step === "createPin" && (
                    <>
                        {header(
                            pinStage === "enter"
                                ? "Create a PIN for this device"
                                : "Enter the PIN again",
                            pinStage === "enter"
                                ? `Next time, sign in with just ${PIN_LENGTH} digits. The PIN only works in this browser.`
                                : "Type the same PIN to confirm it."
                        )}

                        <PinInput
                            key={pinStage}
                            label={pinStage === "enter" ? "New PIN" : "Confirm PIN"}
                            value={pin}
                            invalid={pinInvalid}
                            disabled={busy}
                            onChange={(v) => {
                                setPin(v);
                                setPinInvalid(false);
                            }}
                            onComplete={handlePinCreate}
                        />

                        {errorLine}

                        <div className="login-links">
                            <button type="button" onClick={() => onAuthenticated(user)}>
                                Skip for now
                            </button>
                        </div>
                    </>
                )}
            </section>
        </main>
    );
}

export default Login;
