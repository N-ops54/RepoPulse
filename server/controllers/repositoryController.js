
import {
    getOrganizationRepositories,
    getOrganizationRepositoryReadme,
} from "../services/githubAppService.js";

export async function listRepositories(req, res) {
    try {
        const repositories = await getOrganizationRepositories();

        return res.json({
            count: repositories.length,
            repositories,
            source: "hissupport",
        });
    } catch (error) {
        console.error("Repository fetch error:", error.message);

        return res.status(error.status || 500).json({
            message: "Could not fetch hissupport repositories.",
            error: error.message,
        });
    }
}

export async function getReadme(req, res) {
    try {
        const { owner, repository } = req.params;

        const readme = await getOrganizationRepositoryReadme(
            owner,
            repository
        );

        return res.json(readme);
    } catch (error) {
        console.error("README fetch error:", error.message);

        return res.status(error.status || 500).json({
            message: "Could not fetch repository README.",
            error: error.message,
        });
    }
}
