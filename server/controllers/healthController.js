
import { getRepositoryHealth } from "../services/healthService.js";

export async function getHealthDashboard(req, res) {
    try {
        const accessToken = req.session?.github?.accessToken;

        if (!accessToken) {
            return res.status(401).json({
                message: "Please connect your GitHub account first.",
            });
        }

        const { owner, repository } = req.params;

        if (!owner || !repository) {
            return res.status(400).json({
                message: "Repository owner and name are required.",
            });
        }

        const health = await getRepositoryHealth(
            owner,
            repository,
            accessToken
        );

        return res.json(health);
    } catch (error) {
        console.error("Repository health error:", error.message);

        return res.status(error.status || 500).json({
            message: error.message || "Could not calculate repository health.",
        });
    }
}
