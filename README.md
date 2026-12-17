# StudySprint

StudySprint is a browser-based personal study planner for students. It turns study sessions into weekly progress, subject insights, charts, and revision reminders.

## Features

- Add, edit, and delete study sessions with subject, date, duration, confidence, topic, and optional notes.
- Save all sessions and goals in browser `localStorage`, with no login or backend.
- Search sessions and filter by subject and date range.
- Set daily and weekly study targets.
- View last-7-days totals, subject study-time charts, weekly progress, weakest-subject feedback, and smart alerts.
- Use the focus timer with selectable durations and log completed focus blocks as study sessions.
- Get personalized Study Coach suggestions based on confidence ratings, recent study consistency, and weekly-goal progress. Suggestions are generated locally; no study data is sent to an AI service.
- Responsive laptop and mobile layout.

## Run locally

```bash
npm install
npm run dev
```

For a production build:

```bash
npm run build
npm run preview
```

Run the automated checks for session validation and revision-alert date calculations:

```bash
npm test
```

## Tools and libraries

- React 19
- Vite
- JavaScript / JSX
- CSS
- Browser Local Storage API
- Inter font from Google Fonts
- GitHub Copilot in VS Code (AI coding assistant used during development; not called by the app).
- No external AI model, API, or third-party app-builder service is used at runtime.
