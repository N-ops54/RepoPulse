
import {
    getRepositories,
    getRepositoryReadme,
} from "../services/githubService.js";

export async function listRepositories(req, res) {
    try {
        const accessToken = req.session.github.accessToken;

        const repositories = await getRepositories(accessToken);

        res.json({
            count: repositories.length,
            repositories,
        });
    } catch (error) {
        console.error("Repository fetch error:", error.message);

        res.status(error.status || 500).json({
            message: "Could not fetch GitHub repositories.",
            error: error.message,
        });
    }
}

export async function getReadme(req, res) {
    try {
        const accessToken = req.session.github.accessToken;
        const { owner, repository } = req.params;

        const readme = await getRepositoryReadme(
            owner,
            repository,
            accessToken
        );

        res.json(readme);
    } catch (error) {
        console.error("README fetch error:", error.message);

        res.status(error.status || 500).json({
            message: "Could not fetch repository README.",
            error: error.message,
        });
    }
}
