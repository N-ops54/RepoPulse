
import { useEffect, useState } from "react";
import { getRepositoryCommits } from "../services/githubService";
import "./CommitHistory.css";

const PAGE_SIZE = 10;

function formatDate(dateString) {
    if (!dateString) {
        return "Date unavailable";
    }

    return new Date(dateString).toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function getCommitTitle(message = "") {
    return message.split("\n")[0] || "No commit message";
}

function getCommitDescription(message = "") {
    const lines = message.split("\n").slice(1);
    return lines.join("\n").trim();
}

export default function CommitHistory({ repository }) {
    const [commits, setCommits] = useState([]);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);

    const [since, setSince] = useState("");
    const [until, setUntil] = useState("");

    const [appliedSince, setAppliedSince] = useState("");
    const [appliedUntil, setAppliedUntil] = useState("");

    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState("");

    async function loadCommits({
        requestedPage = 1,
        append = false,
        filterSince = appliedSince,
        filterUntil = appliedUntil,
    } = {}) {
        if (!repository?.owner || !repository?.name) {
            return;
        }

        try {
            if (append) {
                setLoadingMore(true);
            } else {
                setLoading(true);
            }

            setError("");

            const result = await getRepositoryCommits(
                repository.owner,
                repository.name,
                {
                    page: requestedPage,
                    perPage: PAGE_SIZE,
                    since: filterSince || undefined,
                    until: filterUntil || undefined,
                }
            );

            setCommits((currentCommits) =>
                append
                    ? [...currentCommits, ...result.commits]
                    : result.commits
            );

            setPage(result.page);
            setHasMore(result.hasMore);
        } catch (err) {
            setError(
                err.message || "Unable to load commit history."
            );

            if (!append) {
                setCommits([]);
                setHasMore(false);
            }
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    }

    useEffect(() => {
        setSince("");
        setUntil("");
        setAppliedSince("");
        setAppliedUntil("");
        setCommits([]);
        setPage(1);
        setHasMore(false);

        loadCommits({
            requestedPage: 1,
            append: false,
            filterSince: "",
            filterUntil: "",
        });

        // Reload when the selected repository changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [repository?.owner, repository?.name]);

    function applyFilters(event) {
        event.preventDefault();

        if (since && until && since > until) {
            setError("The start date must be before the end date.");
            return;
        }

        setAppliedSince(since);
        setAppliedUntil(until);

        loadCommits({
            requestedPage: 1,
            append: false,
            filterSince: since,
            filterUntil: until,
        });
    }

    function clearFilters() {
        setSince("");
        setUntil("");
        setAppliedSince("");
        setAppliedUntil("");

        loadCommits({
            requestedPage: 1,
            append: false,
            filterSince: "",
            filterUntil: "",
        });
    }

    function loadMore() {
        if (!hasMore || loadingMore) {
            return;
        }

        loadCommits({
            requestedPage: page + 1,
            append: true,
        });
    }

    if (!repository) {
        return null;
    }

    return (
        <section className="commit-history-section">
            <div className="commit-history-heading">
                <div>
                    <p className="section-eyebrow">
                        REPOSITORY ACTIVITY
                    </p>

                    <h2>Commit History</h2>

                    <p className="commit-history-subtitle">
                        Recent changes in {repository.name}
                    </p>
                </div>

                <span className="commit-count">
                    {commits.length} loaded
                </span>
            </div>

            <form
                className="commit-filter-form"
                onSubmit={applyFilters}
            >
                <div className="commit-filter-field">
                    <label htmlFor="commit-since">
                        From
                    </label>

                    <input
                        id="commit-since"
                        type="date"
                        value={since}
                        onChange={(event) =>
                            setSince(event.target.value)
                        }
                    />
                </div>

                <div className="commit-filter-field">
                    <label htmlFor="commit-until">
                        To
                    </label>

                    <input
                        id="commit-until"
                        type="date"
                        value={until}
                        onChange={(event) =>
                            setUntil(event.target.value)
                        }
                    />
                </div>

                <button
                    type="submit"
                    className="commit-filter-button"
                    disabled={loading}
                >
                    Apply filters
                </button>

                <button
                    type="button"
                    className="commit-clear-button"
                    onClick={clearFilters}
                    disabled={loading}
                >
                    Clear
                </button>
            </form>

            {error && (
                <div className="commit-history-error">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="commit-history-state">
                    Loading commit history...
                </div>
            ) : commits.length === 0 ? (
                <div className="commit-history-empty">
                    <h3>No commits found</h3>
                    <p>
                        This repository has no commits matching
                        the selected date range.
                    </p>
                </div>
            ) : (
                <>
                    <div className="commit-timeline">
                        {commits.map((commit) => (
                            <article
                                className="commit-timeline-item"
                                key={commit.sha}
                            >
                                <div className="commit-timeline-marker">
                                    <span />
                                </div>

                                <div className="commit-card">
                                    <div className="commit-card-header">
                                        <div className="commit-author">
                                            {commit.authorAvatar ? (
                                                <img
                                                    src={commit.authorAvatar}
                                                    alt=""
                                                    className="commit-author-avatar"
                                                />
                                            ) : (
                                                <div className="commit-avatar-fallback">
                                                    {commit.authorName
                                                        ?.charAt(0)
                                                        .toUpperCase() || "?"}
                                                </div>
                                            )}

                                            <div>
                                                <strong>
                                                    {commit.author}
                                                </strong>

                                                <span>
                                                    {formatDate(commit.date)}
                                                </span>
                                            </div>
                                        </div>

                                        <a
                                            className="commit-sha"
                                            href={commit.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            title="View commit on GitHub"
                                        >
                                            {commit.shortSha}
                                        </a>
                                    </div>

                                    <h3 className="commit-title">
                                        {getCommitTitle(commit.message)}
                                    </h3>

                                    {getCommitDescription(commit.message) && (
                                        <p className="commit-description">
                                            {getCommitDescription(
                                                commit.message
                                            )}
                                        </p>
                                    )}

                                    <div className="commit-card-footer">
                                        <span>
                                            {commit.parentCount === 2
                                                ? "Merge commit"
                                                : "Commit"}
                                        </span>

                                        <a
                                            href={commit.url}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            View on GitHub ↗
                                        </a>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>

                    {hasMore && (
                        <div className="commit-load-more">
                            <button
                                type="button"
                                onClick={loadMore}
                                disabled={loadingMore}
                            >
                                {loadingMore
                                    ? "Loading..."
                                    : "Load more commits"}
                            </button>
                        </div>
                    )}

                    {!hasMore && commits.length > 0 && (
                        <p className="commit-history-end">
                            You've reached the end of this commit history.
                        </p>
                    )}
                </>
            )}
        </section>
    );
}
