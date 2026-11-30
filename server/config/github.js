
export const githubOAuthConfig = {
    clientId: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    callbackUrl: process.env.GITHUB_CALLBACK_URL,
    scope: process.env.GITHUB_SCOPE || "read:user user:email repo",
};
