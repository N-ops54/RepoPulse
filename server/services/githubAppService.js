
import "dotenv/config";
import fs from "node:fs";
import crypto from "node:crypto";

import { githubAppConfig } from "../config/github.js";

const GITHUB_API = "https://api.github.com";

let cachedToken = null;
let tokenExpiresAt = 0;

// Convert data to Base64 URL-safe format
function base64Url(value) {
    return Buffer.from(value).toString("base64url");
}

// Generate JWT for GitHub App authentication
function generateAppJWT() {
    const {
        clientId,
        privateKeyPath,
    } = githubAppConfig;

    if (!clientId) {
        throw new Error("GITHUB_APP_CLIENT_ID is missing.");
    }

    if (!fs.existsSync(privateKeyPath)) {
        throw new Error(
            `GitHub App private key not found: ${privateKeyPath}`
        );
    }

    const privateKey = fs.readFileSync(privateKeyPath, "utf8");

    const now = Math.floor(Date.now() / 1000);

    const header = {
        alg: "RS256",
        typ: "JWT",
    };

    const payload = {
        iat: now - 60,
        exp: now + 8 * 60,
        iss: clientId,
    };

    const unsignedToken =
        `${base64Url(JSON.stringify(header))}.` +
        `${base64Url(JSON.stringify(payload))}`;

    const signature = crypto
        .createSign("RSA-SHA256")
        .update(unsignedToken)
        .sign(privateKey, "base64url");

    return `${unsignedToken}.${signature}`;
}

// Generate and cache GitHub Installation Access Token
export async function getInstallationToken(forceRefresh = false) {
    if (
        !forceRefresh &&
        cachedToken &&
        Date.now() < tokenExpiresAt - 5 * 60 * 1000
    ) {
        return cachedToken;
    }

    const { installationId } = githubAppConfig;

    if (!installationId) {
        throw new Error(
            "GITHUB_APP_INSTALLATION_ID is missing."
        );
    }

    const jwt = generateAppJWT();

    const response = await fetch(
        `${GITHUB_API}/app/installations/${installationId}/access_tokens`,
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${jwt}`,
                Accept: "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
            },
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            `GitHub installation token failed: ${data.message || response.status
            }`
        );
    }

    cachedToken = data.token;
    tokenExpiresAt = new Date(data.expires_at).getTime();

    return cachedToken;
}

// Generic authenticated GitHub API request
export async function githubAppRequest(endpoint) {
    const token = await getInstallationToken();

    const response = await fetch(
        `${GITHUB_API}${endpoint}`,
        {
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
            },
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            `GitHub API error (${response.status}): ${data.message || "Request failed"
            }`
        );
    }

    return data;
}

// Fetch repositories accessible to the GitHub App installation

export async function getOrganizationRepositories() {
    const repositories = [];

    for (let page = 1; page <= 10; page++) {
        const data = await githubAppRequest(
            `/installation/repositories?per_page=100&page=${page}`
        );

        const currentRepositories = data.repositories || [];
        repositories.push(...currentRepositories);

        if (currentRepositories.length < 100) {
            break;
        }
    }

    const enrichedRepositories = await Promise.all(
        repositories.map(async (repo) => {
            let latestCommit = {
                message: "No commits found",
                date: null,
                author: null,
            };

            try {
                const commits = await githubAppRequest(
                    `/repos/${encodeURIComponent(repo.owner.login)}/${encodeURIComponent(repo.name)}/commits?per_page=1`
                );

                if (commits.length > 0) {
                    const commit = commits[0];

                    latestCommit = {
                        message: commit.commit.message,
                        date: commit.commit.author?.date || null,
                        author:
                            commit.author?.login ||
                            commit.commit.author?.name ||
                            "Unknown",
                    };
                }
            } catch (error) {
                console.error(
                    `Latest commit fetch failed for ${repo.full_name}:`,
                    error.message
                );

                latestCommit.message = "Could not load latest commit";
            }

            return {
                id: repo.id,
                name: repo.name,
                fullName: repo.full_name,
                description: repo.description,
                owner: repo.owner.login,
                ownerAvatar: repo.owner.avatar_url,
                url: repo.html_url,
                defaultBranch: repo.default_branch,
                language: repo.language,
                stars: repo.stargazers_count,
                forks: repo.forks_count,
                openIssues: repo.open_issues_count,
                updatedAt: repo.updated_at,
                pushedAt: repo.pushed_at,
                isPrivate: repo.private,
                lastCommitMessage: latestCommit.message,
                lastCommitDate: latestCommit.date,
                lastCommitAuthor: latestCommit.author,
            };
        })
    );

    return enrichedRepositories;
}





export async function getOrganizationRepositoryReadme(
    owner,
    repository
) {
    const expectedOwner = githubAppConfig.organization.toLowerCase();

    if (owner.toLowerCase() !== expectedOwner) {
        const error = new Error(
            "Repository does not belong to the configured GitHub account."
        );
        error.status = 403;
        throw error;
    }

    const data = await githubAppRequest(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}/readme`
    );

    const content = Buffer.from(
        data.content.replace(/\s/g, ""),
        "base64"
    ).toString("utf-8");

    return {
        name: data.name,
        path: data.path,
        htmlUrl: data.html_url,
        content,
    };
}
