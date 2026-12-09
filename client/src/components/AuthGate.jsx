import { useEffect, useState } from "react";

import Login from "../pages/Login";
import { getSession, logout } from "../services/authService";

/* Shows the login page until the person is signed in to RepoPulse,
   then renders the app. */
function AuthGate({ children }) {
    const [state, setState] = useState({ status: "loading", user: null });

    useEffect(() => {
        let active = true;

        getSession()
            .then((session) => {
                if (!active) return;
                setState(
                    session.authenticated
                        ? { status: "in", user: session.user }
                        : { status: "out", user: null }
                );
            })
            .catch(() => active && setState({ status: "out", user: null }));

        return () => {
            active = false;
        };
    }, []);

    async function handleSignOut() {
        try {
            await logout();
        } finally {
            setState({ status: "out", user: null });
        }
    }

    if (state.status === "loading") return null;

    // Signed in with a temporary password but never changed it (e.g. page refresh):
    // send them back to the "choose a new password" step.
    const needsPasswordChange =
        state.status === "in" && state.user.mustChangePassword;

    if (state.status === "out" || needsPasswordChange) {
        return (
            <Login
                resumeUser={needsPasswordChange ? state.user : null}
                onAuthenticated={(user) => setState({ status: "in", user })}
            />
        );
    }

    return (
        <>
            <div className="session-bar">
                <span>
                    Signed in as {state.user.fullName || state.user.username} (
                    {state.user.role})
                </span>
                <button type="button" onClick={handleSignOut}>
                    Sign out
                </button>
            </div>

            {children}
        </>
    );
}

export default AuthGate;
