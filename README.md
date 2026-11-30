# RepoPulse

### GitHub Repository Intelligence Dashboard

RepoPulse is a web-based GitHub repository dashboard designed to provide developers with a centralized view of their projects. It connects to GitHub, retrieves repository information, and presents important project details through a clean and interactive interface.

The goal of RepoPulse is to make repository information easier to explore, understand, and monitor from a single dashboard.

## Features

### GitHub Authentication
- Connect your GitHub account using GitHub OAuth.
- Access your repositories after authentication.
- Maintain an authenticated session while using the dashboard.

### Repository Dashboard
- Fetch repositories associated with the connected GitHub account.
- View repository names, descriptions, and ownership.
- Explore repository metadata in a centralized interface.

### Repository Selector
- Select a repository from the project dropdown.
- Switch between repositories without leaving the dashboard.
- View the selected repository's overview.

### Repository Overview
View important repository information, including:

- Repository description
- Public or private visibility
- Primary programming language
- Default branch
- Stars and forks
- Open issues
- Last push information
- Latest commit details

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React |
| Development Server | Vite |
| Backend | Node.js |
| API Framework | Express.js |
| Authentication | GitHub OAuth |
| Data Source | GitHub REST API |
| Styling | CSS |

## Project Structure

```text
RepoPulse/
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       │   └── ProjectSelector.jsx
│       ├── services/
│       │   └── githubService.js
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
│
└── server/
    ├── routes/
    ├── services/
    │   └── githubService.js
    ├── package.json
    └── server.js
```

## Getting Started

### Prerequisites

Make sure the following are installed:

- Node.js
- npm
- Git
- A GitHub account

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/RepoPulse.git
cd RepoPulse
```

### 2. Install Frontend Dependencies

```bash
cd client
npm install
```

### 3. Install Backend Dependencies

Open another terminal:

```bash
cd server
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the `server` directory.

```env
PORT=4000
SESSION_SECRET=your_session_secret
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
GITHUB_CALLBACK_URL=http://localhost:4000/auth/github/callback
```

Replace the placeholder values with your actual configuration.

**Security:** Never commit your `.env` file or expose your GitHub client secret in the frontend.

### 5. Start the Backend

From the `server` directory:

```bash
npm run dev
```

The backend should run at:

```text
http://localhost:4000
```

### 6. Start the Frontend

From the `client` directory:

```bash
npm run dev
```

The frontend should run at:

```text
http://localhost:5173
```

Open the frontend URL in your browser and connect your GitHub account.

## Current Development Status

RepoPulse is under active development.

The current implementation includes GitHub authentication, repository fetching, repository selection, and repository overview information.

Additional repository intelligence and analytics features are planned for future iterations.

## Roadmap

- [ ] Repository README viewer
- [ ] Repository activity timeline
- [ ] Commit and pull request analytics
- [ ] Project health score
- [ ] Repository contribution insights
- [ ] AI-powered repository assistant
- [ ] Organization account support

## Purpose

RepoPulse aims to evolve into a repository intelligence platform that helps developers understand their projects, track development activity, and gain meaningful insights from their GitHub repositories.

---

*Built to make GitHub project insights easier to access and understand.*