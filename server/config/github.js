
import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const configDirectory = path.dirname(fileURLToPath(import.meta.url));

export const githubOAuthConfig = {
    clientId: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    callbackUrl: process.env.GITHUB_CALLBACK_URL,
    scope: process.env.GITHUB_SCOPE || "read:user user:email repo",
};

export const githubAppConfig = {
    organization: process.env.GITHUB_ORG || "hissupport",
    appId: process.env.GITHUB_APP_ID,
    clientId: process.env.GITHUB_APP_CLIENT_ID,
    clientSecret: process.env.GITHUB_APP_CLIENT_SECRET,
    installationId: process.env.GITHUB_APP_INSTALLATION_ID,
    privateKeyPath: process.env.GITHUB_APP_PRIVATE_KEY_PATH
        ? path.resolve(process.cwd(), process.env.GITHUB_APP_PRIVATE_KEY_PATH)
        : path.resolve(configDirectory, "repo-pulse-private-key.pem"),
};
