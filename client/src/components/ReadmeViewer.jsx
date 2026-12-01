
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { getRepositoryReadme } from "../services/githubService";

function ReadmeViewer({ repository }) {
    const [readme, setReadme] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!repository) {
            setReadme(null);
            return;
        }

        let isCurrent = true;

        async function loadReadme() {
            try {
                setLoading(true);
                setError("");
                setReadme(null);

                const data = await getRepositoryReadme(
                    repository.owner,
                    repository.name
                );

                if (isCurrent) {
                    setReadme(data);
                }
            } catch (err) {
                if (isCurrent) {
                    setError(
                        err.message || "Unable to load README."
                    );
                }
            } finally {
                if (isCurrent) {
                    setLoading(false);
                }
            }
        }

        loadReadme();

        return () => {
            isCurrent = false;
        };
    }, [repository?.owner, repository?.name]);

    return (
        <section className="readme-section">
            <div className="readme-header">
                <div>
                    <p className="section-eyebrow">
                        PROJECT DOCUMENTATION
                    </p>
                    <h2>README</h2>
                </div>

                {readme?.htmlUrl && (
                    <a
                        className="github-link"
                        href={readme.htmlUrl}
                        target="_blank"
                        rel="noreferrer"
                    >
                        View on GitHub
                    </a>
                )}
            </div>

            {loading && (
                <p className="loading-message">
                    Loading README...
                </p>
            )}

            {!loading && error && (
                <div className="readme-message readme-error">
                    <h3>README unavailable</h3>
                    <p>{error}</p>
                    <p>
                        This repository may not contain a README
                        file, or GitHub may not allow access to it.
                    </p>
                </div>
            )}

            {!loading && !error && readme && (
                <article className="readme-content">
                    <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                            a: ({ node, ...props }) => (
                                <a
                                    {...props}
                                    target="_blank"
                                    rel="noreferrer"
                                />
                            ),
                        }}
                    >
                        {readme.content}
                    </ReactMarkdown>
                </article>
            )}
        </section>
    );
}

export default ReadmeViewer;
