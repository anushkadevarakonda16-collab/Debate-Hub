# Debate Hub — Virtual Debate and Discussion Platform

A responsive frontend student project that allows users to create debate topics, explore discussions, vote agree/disagree, and post arguments.

## Features
- Create and publish a debate with a title, category, description, and author.
- Browse, search, and filter debates by category.
- Sort discussions by recent or popular.
- Open a debate, vote Agree/Disagree, and add arguments.
- Saves debates and discussions in browser `localStorage`.
- Responsive layout for desktop, tablet, and mobile.

## Run in VS Code
1. Extract `Debate-Hub.zip`.
2. Open the extracted `Debate-Hub` folder in Visual Studio Code.
3. Install the **Live Server** extension (Ritwick Dey), if it is not installed.
4. Right-click `index.html` and choose **Open with Live Server**.
5. The app opens in your browser. No database or backend setup is required.

You can also open `index.html` directly in a browser, but Live Server is recommended.

## Project structure
```text
Debate-Hub/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── app.js
└── README.md
```

## Upload to GitHub
Create a new empty repository on GitHub, then open the VS Code terminal inside this project folder and run:

```bash
git init
git add .
git commit -m "Initial commit - Debate Hub"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Replace the URL with your own GitHub repository URL. If Git asks you to sign in, complete the GitHub authentication prompt.

## Note
This is a frontend demonstration. Data is stored in the current browser using `localStorage`; it is not shared between different users or devices. A backend and database can be added later for real multi-user access.
