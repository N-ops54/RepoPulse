
export function requireUserAuth(req, res, next) {
    if (!req.session?.user) {
        return res.status(401).json({
            success: false,
            message: "Please log in."
        });
    }

    next();
}

export function requireMaster(req, res, next) {
    if (!req.session?.user) {
        return res.status(401).json({
            success: false,
            message: "Please log in."
        });
    }

    if (req.session.user.role !== "master") {
        return res.status(403).json({
            success: false,
            message: "Master access required."
        });
    }

    next();
}

export function requireProjectManager(req, res, next) {
    if (!req.session?.user) {
        return res.status(401).json({
            success: false,
            message: "Please log in."
        });
    }

    if (
        !["master", "project_manager"].includes(
            req.session.user.role
        )
    ) {
        return res.status(403).json({
            success: false,
            message: "Project manager access required."
        });
    }

    next();
}
