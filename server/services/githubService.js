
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

async function getLatestCommit(owner, repository, accessToken) {
    try {
        const commits = await githubRequest(
            `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository)}/commits?per_page=1`,
            accessToken
        );

        if (!commits.length) {
            return {
                message: "No commits found",
                date: null,
                author: null,
            };
        }

        const commit = commits[0];

        return {
            message: commit.commit.message,
            date: commit.commit.author?.date || null,
            author: commit.author?.login || commit.commit.author?.name || "Unknown",
        };
    } catch (error) {
        console.error(
            `Latest commit fetch failed for ${owner}/${repository}:`,
            error.message
        );

        return {
            message: "Could not load latest commit",
            date: null,
            author: null,
        };
    }
}

export async function getRepositories(accessToken) {
    const repositories = [];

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

    const enrichedRepositories = await Promise.all(
        repositories.map(async (repo) => {
            const latestCommit = await getLatestCommit(
                repo.owner.login,
                repo.name,
                accessToken
            );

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

                // Latest commit details
                lastCommitMessage: latestCommit.message,
                lastCommitDate: latestCommit.date,
                lastCommitAuthor: latestCommit.author,
            };
        })
    );

    return enrichedRepositories;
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

    const content = Buffer.from(
        data.content,
        "base64"
    ).toString("utf-8");

    return {
        name: data.name,
        path: data.path,
        htmlUrl: data.html_url,
        content,
    };
}
