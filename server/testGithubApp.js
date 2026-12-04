
import {
    getInstallationToken,
    getOrganizationRepositories,
} from "./services/githubAppService.js";

async function testGitHubApp() {
    try {
        console.log("Testing RepoPulse1 GitHub App...");

        const token = await getInstallationToken();

        console.log("Installation authentication: SUCCESS");
        console.log("Installation token received:", Boolean(token));

        const repositories = await getOrganizationRepositories();

        console.log("\nOrganization: hissupport");
        console.log("Repositories found:", repositories.length);

        repositories.forEach((repo) => {
            console.log(
                `- ${repo.fullName} | ${repo.language || "Unknown"}`
            );
        });

        console.log("\nGitHub App integration test completed.");
    } catch (error) {
        console.error("GitHub App test failed:", error.message);
        process.exitCode = 1;
    }
}

testGitHubApp();
