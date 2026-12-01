
import { useEffect, useState } from "react";
import { getRepositoryHealth } from "../services/githubService";
import "./RepositoryHealth.css";

const scoreLabels = [
    ["activity", "Commit activity", 25],
    ["maintenance", "Maintenance", 20],
    ["issueManagement", "Issue management", 20],
    ["pullRequests", "Pull request activity", 15],
    ["documentation", "Documentation", 10],
    ["configuration", "Repository configuration", 10],
];

function MetricCard({ title, value, subtitle, tone, icon }) {
    return (
        <article className={`health-metric-card ${tone}`}>
            <div className="health-metric-top">
                <span>{title}</span>
                <span className="health-metric-icon">{icon}</span>
            </div>

            <strong>{value}</strong>
            <small>{subtitle}</small>
        </article>
    );
}

function ScoreBreakdown({ breakdown }) {
    return (
        <div className="health-breakdown">
            {scoreLabels.map(([key, label, maximum]) => {
                const score = breakdown?.[key] ?? 0;
                const percentage = Math.min(
                    100,
                    Math.max(0, (score / maximum) * 100)
                );

                return (
                    <div className="health-breakdown-row" key={key}>
                        <div className="health-breakdown-label">
                            <span>{label}</span>
                            <strong>
                                {score}/{maximum}
                            </strong>
                        </div>

                        <div className="health-progress-track">
                            <div
                                className="health-progress-fill"
                                style={{ width: `${percentage}%` }}
                            />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

export default function RepositoryHealth({ repository }) {
    const [health, setHealth] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const owner =
        typeof repository?.owner === "string"
            ? repository.owner
            : repository?.owner?.login;

    const repositoryName = repository?.name;

    useEffect(() => {
        if (!owner || !repositoryName) {
            setHealth(null);
            return;
        }

        let cancelled = false;

        async function loadHealth() {
            setLoading(true);
            setError("");
            setHealth(null);

            try {
                const result = await getRepositoryHealth(
                    owner,
                    repositoryName
                );

                if (!cancelled) {
                    setHealth(result);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || "Could not load repository health.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadHealth();

        return () => {
            cancelled = true;
        };
    }, [owner, repositoryName]);

    if (!repository) {
        return null;
    }

    if (loading) {
        return (
            <section className="repository-health-section">
                <div className="health-section-heading">
                    <div>
                        <span className="health-eyebrow">REPOSITORY ANALYTICS</span>
                        <h2>Repository Health</h2>
                    </div>
                </div>

                <div className="health-loading">
                    <span className="health-spinner" />
                    <p>Analyzing repository health...</p>
                </div>
            </section>
        );
    }

    if (error) {
        return (
            <section className="repository-health-section">
                <div className="health-section-heading">
                    <div>
                        <span className="health-eyebrow">REPOSITORY ANALYTICS</span>
                        <h2>Repository Health</h2>
                    </div>
                </div>

                <div className="health-error">
                    <strong>Health analysis failed</strong>
                    <p>{error}</p>
                </div>
            </section>
        );
    }

    if (!health) {
        return null;
    }

    const metrics = health.metrics || {};
    const score = health.healthScore ?? 0;
    const scoreStyle = {
        "--health-score": `${score * 3.6}deg`,
    };

    return (
        <section className="repository-health-section">
            <div className="health-section-heading">
                <div>
                    <span className="health-eyebrow">REPOSITORY ANALYTICS</span>
                    <h2>Repository Health</h2>
                    <p>
                        Maintenance and activity overview for{" "}
                        <strong>{health.repository?.name || repositoryName}</strong>
                    </p>
                </div>

                <span className="health-grade-pill">{health.grade}</span>
            </div>

            <div className="health-dashboard-grid">
                <MetricCard
                    title="Commits · 30 days"
                    value={metrics.commitsLast30Days ?? 0}
                    subtitle="Recent commit activity"
                    tone="health-tone-purple"
                    icon="↗"
                />

                <MetricCard
                    title="Open issues"
                    value={metrics.openIssues ?? 0}
                    subtitle={`${metrics.closedIssues ?? 0} closed issues in sample`}
                    tone="health-tone-pink"
                    icon="◎"
                />

                <MetricCard
                    title="Open pull requests"
                    value={metrics.openPullRequests ?? 0}
                    subtitle={`${metrics.recentPullRequests ?? 0} updated in 30 days`}
                    tone="health-tone-orange"
                    icon="⇄"
                />

                <MetricCard
                    title="Stars"
                    value={metrics.stars ?? 0}
                    subtitle={`${metrics.forks ?? 0} forks`}
                    tone="health-tone-blue"
                    icon="☆"
                />
            </div>

            <div className="health-main-grid">
                <article className="health-panel health-score-panel">
                    <div className="health-panel-heading">
                        <div>
                            <h3>Health Score</h3>
                            <p>Based on repository maintenance indicators</p>
                        </div>
                    </div>

                    <div className="health-score-content">
                        <div className="health-score-ring" style={scoreStyle}>
                            <div className="health-score-ring-inner">
                                <strong>{score}</strong>
                                <span>out of 100</span>
                            </div>
                        </div>

                        <div className="health-score-description">
                            <span className="health-grade-pill">{health.grade}</span>
                            <h4>{health.grade} repository health</h4>
                            <p>
                                This score summarizes activity, maintenance,
                                documentation, and repository configuration.
                            </p>
                        </div>
                    </div>

                    <div className="health-score-footnote">
                        This is a maintenance indicator, not a code security
                        or correctness assessment.
                    </div>
                </article>

                <article className="health-panel">
                    <div className="health-panel-heading">
                        <div>
                            <h3>Score Breakdown</h3>
                            <p>How the score is calculated</p>
                        </div>
                    </div>

                    <ScoreBreakdown breakdown={health.scoreBreakdown} />
                </article>
            </div>

            <div className="health-bottom-grid">
                <article className="health-panel">
                    <div className="health-panel-heading">
                        <div>
                            <h3>Repository Information</h3>
                            <p>Basic repository configuration</p>
                        </div>
                    </div>

                    <div className="health-info-list">
                        <div>
                            <span>Last push</span>
                            <strong>
                                {metrics.daysSinceLastPush === null
                                    ? "Unknown"
                                    : metrics.daysSinceLastPush === 0
                                        ? "Today"
                                        : `${metrics.daysSinceLastPush} days ago`}
                            </strong>
                        </div>

                        <div>
                            <span>README</span>
                            <strong>
                                {metrics.hasReadme ? "Available" : "Missing"}
                            </strong>
                        </div>

                        <div>
                            <span>License</span>
                            <strong>{metrics.license || "Not detected"}</strong>
                        </div>

                        <div>
                            <span>Default branch</span>
                            <strong>{health.repository?.defaultBranch || "Unknown"}</strong>
                        </div>

                        <div>
                            <span>Visibility</span>
                            <strong>{health.repository?.visibility || "Unknown"}</strong>
                        </div>
                    </div>

                    {health.repository?.url && (
                        <a
                            className="health-github-link"
                            href={health.repository.url}
                            target="_blank"
                            rel="noreferrer"
                        >
                            View on GitHub ↗
                        </a>
                    )}
                </article>

                <article className="health-panel">
                    <div className="health-panel-heading">
                        <div>
                            <h3>Repository Insights</h3>
                            <p>Suggested areas to review</p>
                        </div>
                    </div>

                    <div className="health-insights-list">
                        {(health.insights || []).map((insight, index) => (
                            <div className="health-insight" key={`${index}-${insight}`}>
                                <span className="health-insight-bullet">✦</span>
                                <p>{insight}</p>
                            </div>
                        ))}
                    </div>
                </article>
            </div>

            <p className="health-updated-at">
                Calculated at{" "}
                {health.calculatedAt
                    ? new Date(health.calculatedAt).toLocaleString()
                    : "—"}
            </p>
        </section>
    );
}
