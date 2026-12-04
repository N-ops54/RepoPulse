
import crypto from "node:crypto";
import { githubOAuthConfig } from "../config/github.js";

const GITHUB_AUTHORIZE_URL =
    "https://github.com/login/oauth/authorize";

const GITHUB_TOKEN_URL =
    "https://github.com/login/oauth/access_token";

const GITHUB_API_URL = "https://api.github.com";


export function startGitHubLogin(req, res) {
    if (
        !githubOAuthConfig.clientId ||
        !githubOAuthConfig.clientSecret ||
        !githubOAuthConfig.callbackUrl
    ) {
        return res.status(500).send(
            "GitHub OAuth environment variables are missing."
        );
    }

    const state = crypto.randomBytes(24).toString("hex");

    req.session.oauthState = state;

    const params = new URLSearchParams({
        client_id: githubOAuthConfig.clientId,
        redirect_uri: githubOAuthConfig.callbackUrl,
        scope: githubOAuthConfig.scope,
        state,
    });

    // Save the session before redirecting to GitHub
    req.session.save((error) => {
        if (error) {
            console.error("OAuth session save error:", error);

            return res.status(500).send(
                "Could not initialize GitHub login."
            );
        }

        res.redirect(
            `${GITHUB_AUTHORIZE_URL}?${params.toString()}`
        );
    });
}


export async function githubCallback(req, res) {
    const { code, state, error } = req.query;

    if (error) {
        return res.status(400).send(
            `GitHub authorization failed: ${error}`
        );
    }

    if (
        !code ||
        !state ||
        !req.session.oauthState ||
        state !== req.session.oauthState
    ) {
        return res.status(400).send(
            "Invalid OAuth state. Please try connecting again."
        );
    }

    delete req.session.oauthState;

    try {
        // Exchange authorization code for access token
        const tokenResponse = await fetch(GITHUB_TOKEN_URL, {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                client_id: githubOAuthConfig.clientId,
                client_secret: githubOAuthConfig.clientSecret,
                code,
                redirect_uri: githubOAuthConfig.callbackUrl,
            }),
        });

        const tokenData = await tokenResponse.json();

        if (!tokenResponse.ok || tokenData.error) {
            return res.status(401).send(
                "Could not exchange GitHub authorization code."
            );
        }

        const accessToken = tokenData.access_token;

        if (!accessToken) {
            return res.status(401).send(
                "GitHub did not return an access token."
            );
        }

        // Fetch authenticated GitHub user
        const userResponse = await fetch(
            `${GITHUB_API_URL}/user`,
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    Accept: "application/vnd.github+json",
                    "X-GitHub-Api-Version": "2022-11-28",
                },
            }
        );

        if (!userResponse.ok) {
            return res.status(401).send(
                "Could not retrieve GitHub account details."
            );
        }

        const user = await userResponse.json();

        // Regenerate session to reduce session fixation risk
        req.session.regenerate((sessionError) => {
            if (sessionError) {
                return res.status(500).send(
                    "Could not create login session."
                );
            }

            req.session.github = {
                accessToken,
                user: {
                    id: user.id,
                    login: user.login,
                    name: user.name,
                    avatarUrl: user.avatar_url,
                    profileUrl: user.html_url,
                },
            };

            req.session.save((saveError) => {
                if (saveError) {
                    return res.status(500).send(
                        "Could not save login session."
                    );
                }

                res.redirect(
                    `${process.env.CLIENT_ORIGIN || "http://localhost:5173"}/?github=connected`
                );
            });
        });
    } catch (err) {
        console.error("GitHub OAuth error:", err.message);

        res.status(500).send(
            "An error occurred while connecting to GitHub."
        );
    }
}

export function getGitHubSession(req, res) {
    if (!req.session.github) {
        return res.json({
            connected: false,
            user: null,
        });
    }

    res.json({
        connected: true,
        user: req.session.github.user,
    });
}

export function logoutGitHub(req, res) {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                message: "Could not log out.",
            });
        }

        res.clearCookie("repopulse.sid");

        res.json({
            message: "Disconnected from GitHub.",
        });
    });
}
