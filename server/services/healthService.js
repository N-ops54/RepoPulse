
const GITHUB_API = "https://api.github.com";

async function githubRequest(path, accessToken) {
    const response = await fetch(`${GITHUB_API}${path}`, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const error = new Error(
            data.message || "GitHub API request failed."
        );
        error.status = response.status;
        throw error;
    }

    return data;
}

function daysBetween(dateString) {
    if (!dateString) return null;

    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return null;

    return Math.floor(
        (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24)
    );
}

function clamp(value, min = 0, max = 100) {
    return Math.max(min, Math.min(max, value));
}

function scoreActivity(commitCount) {
    if (commitCount >= 30) return 25;
    if (commitCount >= 20) return 22;
    if (commitCount >= 10) return 18;
    if (commitCount >= 5) return 14;
    if (commitCount >= 1) return 8;
    return 0;
}

function scoreFreshness(daysSincePush) {
    if (daysSincePush === null) return 0;
    if (daysSincePush <= 7) return 20;
    if (daysSincePush <= 30) return 17;
    if (daysSincePush <= 90) return 12;
    if (daysSincePush <= 180) return 6;
    return 0;
}

function scoreIssueManagement(openIssues, closedIssues) {
    const total = openIssues + closedIssues;

    if (total === 0) return 20;

    const closedRatio = closedIssues / total;
    return Math.round(clamp(closedRatio * 20));
}

function scorePullRequests(recentPullRequests) {
    if (recentPullRequests >= 10) return 15;
    if (recentPullRequests >= 5) return 12;
    if (recentPullRequests >= 2) return 9;
    if (recentPullRequests >= 1) return 6;
    return 0;
}

function scoreDocumentation(hasReadme) {
    return hasReadme ? 10 : 0;
}

function scoreConfiguration(repository) {
    let score = 0;

    if (repository.license) score += 5;
    if (repository.description) score += 2;
    if (Array.isArray(repository.topics) && repository.topics.length > 0) {
        score += 3;
    }

    return score;
}

function getGrade(score) {
    if (score >= 90) return "Excellent";
    if (score >= 75) return "Good";
    if (score >= 60) return "Fair";
    if (score >= 40) return "Needs Attention";
    return "Poor";
}

function buildInsights({
    commitCount,
    daysSincePush,
    openIssues,
    recentPullRequests,
    hasReadme,
    hasLicense,
}) {
    const insights = [];

    if (commitCount >= 10) {
        insights.push("The repository has active commit activity in the last 30 days.");
    } else if (commitCount === 0) {
        insights.push("No commits were found in the last 30 days.");
    } else {
        insights.push("Commit activity has been relatively low in the last 30 days.");
    }

    if (daysSincePush !== null && daysSincePush > 90) {
        insights.push("The repository has not been updated for more than 90 days.");
    }

    if (openIssues >= 10) {
        insights.push(`There are ${openIssues} open issues to review.`);
    }

    if (recentPullRequests === 0) {
        insights.push("No recently updated pull requests were found in the sampled results.");
    }

    if (!hasReadme) {
        insights.push("A README file was not found. Add documentation to help contributors understand the project.");
    }

    if (!hasLicense) {
        insights.push("No repository license was detected.");
    }

    if (insights.length === 0) {
        insights.push("The repository has a healthy set of basic maintenance indicators.");
    }

    return insights;
}

export async function getRepositoryHealth(
    owner,
    repositoryName,
    accessToken
) {
    const encodedOwner = encodeURIComponent(owner);
    const encodedRepository = encodeURIComponent(repositoryName);
    const repoPath = `/repos/${encodedOwner}/${encodedRepository}`;

    const since = new Date(
        Date.now() - 30 * 24 * 60 * 60 * 1000
    ).toISOString();

    const [
        repository,
        commits,
        openIssues,
        closedIssues,
        pullRequests,
        readme,
    ] = await Promise.all([
        githubRequest(repoPath, accessToken),

        githubRequest(
            `${repoPath}/commits?since=${encodeURIComponent(since)}&per_page=100`,
            accessToken
        ),

        githubRequest(
            `${repoPath}/issues?state=open&per_page=100`,
            accessToken
        ),

        githubRequest(
            `${repoPath}/issues?state=closed&per_page=100`,
            accessToken
        ),

        githubRequest(
            `${repoPath}/pulls?state=all&sort=updated&direction=desc&per_page=100`,
            accessToken
        ),

        githubRequest(`${repoPath}/readme`, accessToken).catch((error) => {
            if (error.status === 404) return null;
            throw error;
        }),
    ]);

    const issueItems = Array.isArray(openIssues) ? openIssues : [];
    const closedIssueItems = Array.isArray(closedIssues) ? closedIssues : [];
    const pullRequestItems = Array.isArray(pullRequests) ? pullRequests : [];
    const commitItems = Array.isArray(commits) ? commits : [];

    const actualOpenIssues = issueItems.filter(
        (item) => !item.pull_request
    );

    const actualClosedIssues = closedIssueItems.filter(
        (item) => !item.pull_request
    );

    const recentPullRequests = pullRequestItems.filter((pr) => {
        const updatedDays = daysBetween(pr.updated_at);
        return updatedDays !== null && updatedDays <= 30;
    });

    const daysSincePush = daysBetween(repository.pushed_at);
    const hasReadme = Boolean(readme);
    const hasLicense = Boolean(repository.license);

    const scoreBreakdown = {
        activity: scoreActivity(commitItems.length),
        maintenance: scoreFreshness(daysSincePush),
        issueManagement: scoreIssueManagement(
            actualOpenIssues.length,
            actualClosedIssues.length
        ),
        pullRequests: scorePullRequests(recentPullRequests.length),
        documentation: scoreDocumentation(hasReadme),
        configuration: scoreConfiguration(repository),
    };

    const healthScore = clamp(
        Object.values(scoreBreakdown).reduce((sum, value) => sum + value, 0)
    );

    const insights = buildInsights({
        commitCount: commitItems.length,
        daysSincePush,
        openIssues: actualOpenIssues.length,
        recentPullRequests: recentPullRequests.length,
        hasReadme,
        hasLicense,
    });

    return {
        repository: {
            name: repository.full_name,
            description: repository.description,
            url: repository.html_url,
            defaultBranch: repository.default_branch,
            visibility: repository.private ? "Private" : "Public",
            createdAt: repository.created_at,
            updatedAt: repository.updated_at,
            pushedAt: repository.pushed_at,
        },
        healthScore,
        grade: getGrade(healthScore),
        scoreBreakdown,
        metrics: {
            commitsLast30Days: commitItems.length,
            daysSinceLastPush: daysSincePush,
            openIssues: actualOpenIssues.length,
            closedIssues: actualClosedIssues.length,
            openPullRequests: pullRequestItems.filter(
                (pr) => pr.state === "open"
            ).length,
            recentPullRequests: recentPullRequests.length,
            stars: repository.stargazers_count,
            forks: repository.forks_count,
            watchers: repository.subscribers_count,
            hasReadme,
            hasLicense,
            license: repository.license?.spdx_id || null,
        },
        insights,
        calculatedAt: new Date().toISOString(),
    };
}
