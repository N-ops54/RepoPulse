
import { useEffect, useState } from "react";
import {
    getGitHubUser,
    getRepositories,
} from "./services/githubService";

function App() {
    const [user, setUser] = useState(null);
    const [repositories, setRepositories] = useState([]);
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
                    return;
                }

                setUser(session.user);

                const repositoryData = await getRepositories();

                setRepositories(repositoryData.repositories || []);
            } catch (err) {
                setError(err.message || "Something went wrong.");
            } finally {
                setLoading(false);
            }
        }

        loadDashboard();
    }, []);

    function connectGitHub() {
        window.location.href = "http://localhost:4000/auth/github";
    }

    if (loading) {
        return (
            <main className="page">
                <h1>RepoPulse</h1>
                <p>Loading your GitHub projects...</p>
            </main>
        );
    }

    if (!user) {
        return (
            <main className="page">
                <section className="welcome-card">
                    <h1>RepoPulse</h1>
                    <p>
                        Connect your GitHub account to view and monitor
                        your repositories.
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
                <div>
                    <h1>RepoPulse</h1>
                    <p>GitHub Project Monitoring Dashboard</p>
                </div>

                <div className="user-profile">
                    {user.avatarUrl && (
                        <img
                            src={user.avatarUrl}
                            alt="GitHub avatar"
                            className="avatar"
                        />
                    )}

                    <span>{user.login}</span>
                </div>
            </header>

            <section className="summary">
                <div className="summary-card">
                    <span>Total repositories</span>
                    <strong>{repositories.length}</strong>
                </div>

                <div className="summary-card">
                    <span>Public repositories</span>
                    <strong>
                        {repositories.filter((repo) => !repo.isPrivate).length}
                    </strong>
                </div>

                <div className="summary-card">
                    <span>Private repositories</span>
                    <strong>
                        {repositories.filter((repo) => repo.isPrivate).length}
                    </strong>
                </div>
            </section>

            <section className="repositories-section">
                <h2>Your Projects</h2>

                {error && <p className="error">{error}</p>}

                {repositories.length === 0 ? (
                    <p>No repositories were found.</p>
                ) : (
                    <div className="repository-grid">
                        {repositories.map((repo) => (
                            <article className="repository-card" key={repo.id}>
                                <div className="repo-title">
                                    <h3>{repo.name}</h3>

                                    <span className={repo.isPrivate ? "private" : "public"}>
                                        {repo.isPrivate ? "Private" : "Public"}
                                    </span>
                                </div>

                                <p className="repo-description">
                                    {repo.description || "No description provided."}
                                </p>

                                <div className="repo-stats">
                                    <span>
                                        Language: {repo.language || "Not specified"}
                                    </span>
                                    <span>★ {repo.stars}</span>
                                    <span>Forks: {repo.forks}</span>
                                </div>

                                <p className="repo-updated">
                                    Last updated:{" "}
                                    {repo.updatedAt
                                        ? new Date(repo.updatedAt).toLocaleDateString()
                                        : "Unknown"}
                                </p>

                                <a
                                    href={repo.url}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    View on GitHub →
                                </a>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}

export default App;
