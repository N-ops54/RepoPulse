
import {
    getRepositoryCommits,
} from "../services/githubService.js";

function normalizeDate(value, fieldName) {
    if (!value) {
        return null;
    }

    let normalizedValue = value;

    // For date-only values, include the full selected day.
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        normalizedValue =
            fieldName === "until"
                ? `${value}T23:59:59Z`
                : `${value}T00:00:00Z`;
    }

    const parsedDate = new Date(normalizedValue);

    if (Number.isNaN(parsedDate.getTime())) {
        const error = new Error(
            `Invalid ${fieldName} date. Use YYYY-MM-DD or ISO date/time.`
        );

        error.status = 400;
        throw error;
    }

    return parsedDate.toISOString();
}

export async function getCommitHistory(req, res) {
    try {
        const accessToken = req.session.github.accessToken;

        const { owner, repository } = req.params;

        const page = Number.parseInt(req.query.page, 10) || 1;
        const perPage =
            Number.parseInt(req.query.per_page, 10) || 10;

        if (page < 1) {
            return res.status(400).json({
                message: "Page must be greater than or equal to 1.",
            });
        }

        if (perPage < 1 || perPage > 100) {
            return res.status(400).json({
                message: "per_page must be between 1 and 100.",
            });
        }

        const since = normalizeDate(req.query.since, "since");
        const until = normalizeDate(req.query.until, "until");

        if (
            since &&
            until &&
            new Date(since) > new Date(until)
        ) {
            return res.status(400).json({
                message:
                    "'since' must be earlier than or equal to 'until'.",
            });
        }

        console.log("Commit history request:", {
            owner,
            repository,
            page,
            perPage,
        });

        const commits = await getRepositoryCommits(
            owner,
            repository,
            accessToken,
            {
                page,
                perPage,
                since,
                until,
            }
        );

        res.json({
            repository: `${owner}/${repository}`,
            page,
            perPage,
            count: commits.length,
            hasMore: commits.length === perPage,
            commits,
        });
    } catch (error) {
        console.error(
            "Commit history fetch error:",
            error.message
        );

        res.status(error.status || 500).json({
            message: "Could not fetch repository commit history.",
            error: error.message,
        });
    }
}
