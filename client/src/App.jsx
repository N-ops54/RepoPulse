
import { useEffect, useState } from "react";

import ProjectSelector from "./components/ProjectSelector";
import ReadmeViewer from "./components/ReadmeViewer";
import CommitHistory from "./components/CommitHistory";

import {
    getGitHubUser,
    getRepositories,
} from "./services/githubService";

function App() {
    const [user, setUser] = useState(null);
    const [repositories, setRepositories] = useState([]);
    const [selectedRepository, setSelectedRepository] = useState(null);

    const [openReadmeRepositoryId, setOpenReadmeRepositoryId] =
        useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function loadDashboard() {
            try {
                setLoading(true);
                setError("");

                const session = await getGitHubUser();

                if (!session.connected) {
                    setUser(null);
                    setRepositories([]);
                    setSelectedRepository(null);
                    setOpenReadmeRepositoryId(null);
                    return;
                }

                setUser(session.user);

                const repositoryData = await getRepositories();
                const repoList = repositoryData.repositories || [];

                setRepositories(repoList);

                if (repoList.length > 0) {
                    setSelectedRepository(repoList[0]);
                }
            } catch (err) {
                setError(err.message || "Unable to load dashboard.");
            } finally {
                setLoading(false);
            }
        }

        loadDashboard();
    }, []);

    function connectGitHub() {
        window.location.href = "http://localhost:4000/auth/github";
    }

    function toggleReadme(repositoryId) {
        setOpenReadmeRepositoryId((currentId) =>
            currentId === repositoryId ? null : repositoryId
        );
    }

    if (loading) {
        return (
            <main className="page">
                <h1>RepoPulse</h1>

                <p className="loading-message">
                    Loading your GitHub projects...
                </p>
            </main>
        );
    }

    if (!user) {
        return (
            <main className="page">
                <section className="welcome-card">
                    <h1>RepoPulse</h1>

                    <p>
                        Connect your GitHub account to monitor your
                        repositories and project progress.
                    </p>

                    <button onClick={connectGitHub}>
                        Connect GitHub
                    </button>

                    {error && <p className="error">{error}</p>}
                </section>
            </main>
        );
    }

    return (
        <main className="page">
            <header className="dashboard-header">
                <div className="brand">
                    <div className="brand-icon">R</div>

                    <div>
                        <h1>RepoPulse</h1>
                        <p>GitHub Project Dashboard</p>
                    </div>
                </div>

                <div className="user-profile">
                    {user.avatarUrl && (
                        <img
                            src={user.avatarUrl}
                            alt={`${user.login} avatar`}
                            className="avatar"
                        />
                    )}

                    <span>{user.login}</span>
                </div>
            </header>

            {error && <p className="error">{error}</p>}

            <section className="project-selection-section">
                <ProjectSelector
                    repositories={repositories}
                    selectedRepository={selectedRepository}
                    onSelectRepository={setSelectedRepository}
                />
            </section>

            {repositories.length === 0 ? (
                <section className="empty-state">
                    <h2>No repositories found</h2>

                    <p>
                        Your GitHub account does not currently have
                        repositories available to RepoPulse.
                    </p>
                </section>
            ) : (
                <>
                    {selectedRepository && (
                        <>
                            <section className="selected-project">
                                <div className="selected-project-header">
                                    <div>
                                        <p className="section-eyebrow">
                                            SELECTED PROJECT
                                        </p>

                                        <h2>
                                            {selectedRepository.name}
                                        </h2>

                                        <p className="project-description">
                                            {selectedRepository.description ||
                                                "No description provided."}
                                        </p>
                                    </div>

                                    <a
                                        className="github-link"
                                        href={selectedRepository.url}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        View on GitHub ↗
                                    </a>
                                </div>

                                <div className="project-tags">
                                    <span>
                                        {selectedRepository.language ||
                                            "Language not detected"}
                                    </span>

                                    <span>
                                        {selectedRepository.isPrivate
                                            ? "Private"
                                            : "Public"}
                                    </span>

                                    <span>
                                        Branch:{" "}
                                        {selectedRepository.defaultBranch}
                                    </span>
                                </div>

                                <div className="project-metrics">
                                    <div className="project-metric">
                                        <span>Stars</span>
                                        <strong>
                                            {selectedRepository.stars}
                                        </strong>
                                    </div>

                                    <div className="project-metric">
                                        <span>Forks</span>
                                        <strong>
                                            {selectedRepository.forks}
                                        </strong>
                                    </div>

                                    <div className="project-metric">
                                        <span>Open issues</span>
                                        <strong>
                                            {selectedRepository.openIssues}
                                        </strong>
                                    </div>
                                </div>

                                <div className="latest-commit">
                                    <span className="commit-label">
                                        LATEST COMMIT
                                    </span>

                                    <p className="commit-message">
                                        {selectedRepository.lastCommitMessage ||
                                            "No commit message available"}
                                    </p>

                                    <div className="commit-meta">
                                        <span>
                                            {selectedRepository.lastCommitAuthor ||
                                                selectedRepository.owner}
                                        </span>

                                        {selectedRepository.lastCommitDate && (
                                            <span>
                                                {new Date(
                                                    selectedRepository.lastCommitDate
                                                ).toLocaleDateString()}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </section>

                            {/* Feature 3: Commit history for selected repository */}
                            <CommitHistory
                                repository={selectedRepository}
                            />
                        </>
                    )}

                    <section className="repositories-section">
                        <div className="section-heading">
                            <div>
                                <h2>Your repositories</h2>

                                <p>
                                    Select a repository or expand its README.
                                </p>
                            </div>

                            <span className="repository-count">
                                {repositories.length} repositories
                            </span>
                        </div>

                        <div className="repository-grid">
                            {repositories.map((repo) => {
                                const isSelected =
                                    selectedRepository?.id === repo.id;

                                const isReadmeOpen =
                                    openReadmeRepositoryId === repo.id;

                                return (
                                    <article
                                        className={`repository-card-wrapper ${isSelected ? "selected" : ""
                                            } ${isReadmeOpen ? "expanded" : ""
                                            }`}
                                        key={repo.id}
                                    >
                                        <button
                                            type="button"
                                            className="repository-card-select"
                                            onClick={() =>
                                                setSelectedRepository(repo)
                                            }
                                        >
                                            <div className="repo-card-top">
                                                <h3>{repo.name}</h3>

                                                <span
                                                    className={
                                                        repo.isPrivate
                                                            ? "private"
                                                            : "public"
                                                    }
                                                >
                                                    {repo.isPrivate
                                                        ? "Private"
                                                        : "Public"}
                                                </span>
                                            </div>

                                            <p className="repo-description">
                                                {repo.description ||
                                                    "No description provided."}
                                            </p>

                                            <div className="repo-stats">
                                                <span>
                                                    {repo.language ||
                                                        "Unknown language"}
                                                </span>

                                                <span>★ {repo.stars}</span>

                                                <span>
                                                    Forks: {repo.forks}
                                                </span>
                                            </div>

                                            <div className="repo-card-footer">
                                                {isSelected
                                                    ? "Selected project"
                                                    : "Select project →"}
                                            </div>
                                        </button>

                                        <div className="repo-card-actions">
                                            <button
                                                type="button"
                                                className="readme-toggle-button"
                                                aria-expanded={isReadmeOpen}
                                                onClick={() =>
                                                    toggleReadme(repo.id)
                                                }
                                            >
                                                {isReadmeOpen
                                                    ? "Hide README"
                                                    : "View README"}

                                                <span>
                                                    {isReadmeOpen ? "−" : "+"}
                                                </span>
                                            </button>
                                        </div>

                                        {isReadmeOpen && (
                                            <div className="repo-readme-expanded">
                                                <ReadmeViewer
                                                    repository={repo}
                                                />
                                            </div>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    </section>
                </>
            )}
        </main>
    );
}

export default App;
