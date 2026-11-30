
import React from "react";

function App() {
    return (
        <div className="app">
            <aside className="sidebar">
                <div className="brand">
                    <span className="brand-icon">R</span>
                    <span>RepoPulse</span>
                </div>

                <p className="sidebar-label">WORKSPACE</p>

                <nav>
                    <button className="nav-item active">
                        Project Overview
                    </button>

                    <button className="nav-item">
                        Pull Requests
                    </button>

                    <button className="nav-item">
                        Issues & Tasks
                    </button>

                    <button className="nav-item">
                        Contributors
                    </button>
                </nav>

                <div className="sidebar-footer">
                    <p>GitHub Integration</p>
                    <span className="connection-status">
                        Demo mode
                    </span>
                </div>
            </aside>

            <main className="main-content">
                <header className="topbar">
                    <span>Workspace / Projects</span>

                    <button className="connect-button">
                        Connect GitHub
                    </button>
                </header>

                <section className="welcome">
                    <p className="eyebrow">
                        ENGINEERING COMMAND CENTER
                    </p>

                    <h1>
                        Project progress,
                        <span> without the guesswork.</span>
                    </h1>

                    <p>
                        Understand what shipped, who contributed,
                        and what still needs attention.
                    </p>
                </section>

                <section className="project-section">
                    <h2>Projects</h2>

                    <p>
                        Your GitHub repositories will appear here
                        after connecting your account.
                    </p>
                </section>
            </main>
        </div>
    );
}

export default App;
