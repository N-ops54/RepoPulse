
export function requireGitHubAuth(req, res, next) {
    if (!req.session?.github?.accessToken) {
        return res.status(401).json({
            message: "Please connect your GitHub account first.",
        });
    }

    next();
}
