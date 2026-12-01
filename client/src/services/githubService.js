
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

// Feature 3: Repository commit history
export async function getRepositoryCommits(
    owner,
    repository,
    options = {}
) {
    const {
        page = 1,
        perPage = 10,
        since,
        until,
    } = options;

    const params = new URLSearchParams({
        page: String(page),
        per_page: String(perPage),
    });

    if (since) {
        params.set("since", since);
    }

    if (until) {
        params.set("until", until);
    }

    const response = await fetch(
        `${API_BASE}/api/activity/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}/commits?${params.toString()}`,
        {
            credentials: "include",
        }
    );

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            result.error ||
            result.message ||
            "Could not fetch commit history."
        );
    }

    return result;
}


export async function getRepositoryHealth(owner, repository) {
    const response = await fetch(
        `${API_BASE}/api/health/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}`,
        {
            credentials: "include",
        }
    );

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            result.message || "Could not load repository health."
        );
    }

    return result;
}
