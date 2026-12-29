# Debate Hub — Full-Stack Virtual Debate Platform

A responsive debate and discussion platform built with **HTML, CSS, vanilla JavaScript, Node.js, Express and SQLite**. It includes account registration/login, debate creation, search, category filters, agree/disagree voting, threaded comments/replies, profiles, activity stats and a leaderboard.

## Requirements

- Node.js 18 or newer
- npm (installed with Node.js)
- Visual Studio Code (recommended)

## Run in VS Code

1. Download and extract `Debate-Hub-FullStack.zip`.
2. Open the extracted **debate-hub-fullstack** folder in VS Code (`File → Open Folder`).
3. Open the integrated terminal (`Terminal → New Terminal`).
4. Install dependencies:

   ```bash
   npm install
   ```

5. (Optional) Copy `.env.example` to `.env` and change `SESSION_SECRET` to a long random value.
6. Start the application:

   ```bash
   npm start
   ```

7. Open **http://localhost:3000** in your browser.

For development with automatic restart:

```bash
npm run dev
```

## Demo account

The database seeds a demo account on first run:

- Email: `community@debatehub.demo`
- Password: `DebateHub123!`

You can also register a new account. Change the demo password or remove the demo account before a public deployment.

## Features

- Register, log in and log out (passwords hashed with bcrypt)
- Create debates with title, description and category
- Search by debate title, description or author
- Filter by category and sort by recent or trending
- Agree/disagree voting (one vote per user per debate; users can change or remove their vote)
- Comments and one-level replies
- User profile with bio and debates started
- Community stats and leaderboard
- Responsive navy, purple and white interface
- Persistent SQLite database and SQLite-backed sessions

## Project structure

```text
debate-hub-fullstack/
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── src/
│   ├── db.js
│   └── server.js
├── data/                 # created automatically; database is stored here
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Upload to GitHub from VS Code

Create an empty repository on GitHub first. Do not initialize it with a README if you plan to push this folder as-is.

In the VS Code terminal, from the project folder, run:

```bash
git init
git add .
git commit -m "Build Debate Hub full-stack platform"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Replace the remote URL with your actual repository URL. If `origin` already exists, use:

```bash
git remote set-url origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Never commit `.env`, `node_modules` or the local database. They are excluded by `.gitignore`.

## Important: GitHub Pages vs full-stack hosting

**GitHub Pages only hosts static files.** It cannot run the Express server, login API or SQLite database. Uploading this project to GitHub stores the source code, but the full application will not work as a live site on GitHub Pages.

To publish the working full-stack app, deploy the Node.js application to a hosting service that supports persistent server processes and persistent disk storage (for SQLite), or migrate the database to a managed database supported by your host. Set `SESSION_SECRET` and `NODE_ENV=production` in the host's environment variables. Use HTTPS in production.

## Notes and next steps

- SQLite data is stored in `data/debatehub.db`; back it up before moving or redeploying.
- This is a functional student-project starter. Before public production use, add email verification, password reset, CSRF protection, moderation/reporting, stronger validation, and a managed database/backup strategy.
- The app uses server-side sessions. Do not use the default development session secret in production.
