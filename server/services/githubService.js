
const GITHUB_API = "https://api.github.com";

async function githubRequest(path, accessToken) {
    const response = await fetch(`${GITHUB_API}${path}`, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        },
    });

    const data = await response.json();

    if (!response.ok) {
        const error = new Error(
            data.message || "GitHub API request failed"
        );

        error.status = response.status;
        throw error;
    }

    return data;
}

export async function getRepositories(accessToken) {
    const repositories = [];

    // Fetch up to 100 repositories per page.
    for (let page = 1; page <= 5; page++) {
        const data = await githubRequest(
            `/user/repos?per_page=100&page=${page}&sort=updated&direction=desc`,
            accessToken
        );

        repositories.push(...data);

        if (data.length < 100) {
            break;
        }
    }

    return repositories.map((repo) => ({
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
    }));
}

export async function getRepositoryReadme(
    owner,
    repository,
    accessToken
) {
    const data = await githubRequest(
        `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}/readme`,
        accessToken
    );

    // GitHub returns README content as Base64.
    const content = Buffer.from(data.content, "base64").toString("utf-8");

    return {
        name: data.name,
        path: data.path,
        htmlUrl: data.html_url,
        content,
    };
}
