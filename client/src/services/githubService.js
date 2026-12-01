
const API_BASE = "http://localhost:4000";

export async function getGitHubUser() {
    const response = await fetch(`${API_BASE}/auth/me`, {
        credentials: "include",
    });

    if (!response.ok) {
        throw new Error("Could not check GitHub login.");
    }

    return response.json();
}

export async function getRepositories() {
    const response = await fetch(`${API_BASE}/api/repositories`, {
        credentials: "include",
    });

    if (!response.ok) {
        const result = await response.json().catch(() => ({}));

        throw new Error(
            result.message || "Could not load repositories."
        );
    }

    return response.json();
}

export async function getRepositoryReadme(owner, repository) {
    const response = await fetch(
        `${API_BASE}/api/repositories/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}/readme`,
        {
            credentials: "include",
        }
    );

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            result.message || "Could not load repository README."
        );
    }

    return result;
}