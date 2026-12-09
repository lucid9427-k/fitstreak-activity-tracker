# FitStreak

**Move better. Build consistency. Stay active.**

FitStreak is a privacy-first activity tracker that helps students and anyone who wants to move more build consistent habits. Log activities, set a weekly movement goal, and see progress in a simple dashboard.

> This project is for activity tracking and habit building. It is not medical advice or a health assessment tool.

## Features

- Log activities with a date, category, duration, energy rating (1–5), and optional note.
- Review, search, and filter activity history.
- Edit or delete entries and see dashboard totals update.
- Set a weekly active-minute goal and track progress.
- View weekly activity charts, active days, and data-based alerts.
- Choose between two color schemes—green/violet or black/amber—with light, dark, and system appearance modes.
- Use the app without creating an account.

## Privacy and storage

FitStreak is designed to keep activity data in the browser using LocalStorage. It does not require accounts or a server. LocalStorage is specific to the browser and device, is not encrypted, and may be cleared by the user or browser. Use sample data for demonstrations; do not enter passwords or sensitive medical information.

## Tech stack

Planned stack:

- React and Vite
- JavaScript
- CSS variables and responsive CSS
- Recharts for charts
- Lucide React for icons
- Browser LocalStorage for persistence

The implementation may evolve; see `package.json` for the dependencies actually used.

## Getting started

You need a current Node.js LTS release and npm installed.

```bash
git clone <your-github-repository-url>
cd <repository-folder>
npm install
npm run dev
```

Open the local URL printed by Vite in your browser. Available scripts depend on the generated project; check `package.json` for commands such as `npm run build` or `npm run test`.

## Project structure

```text
src/
├── components/   # Shared layout, activity, and dashboard UI
├── context/      # Shared app and theme state
├── pages/        # Dashboard, activities, and settings
├── styles/       # Theme tokens and responsive styles
└── utils/        # Date, validation, calculations, and storage logic
```

## Competition requirements

The Buildathon version is intended to demonstrate:

1. Activity entry with validation.
2. Saved activity history.
3. Editing and deletion.
4. Search and filters.
5. Weekly goal and dashboard metrics.
6. Smart alerts that respond to saved activity data, including a date-based alert.

The project uses fictional/sample data for screenshots and demonstrations.

## Development workflow

The project is built with Lovable and synchronized with GitHub so the code can also be reviewed and edited locally. Keep the repository as the shared source of truth: allow sync to finish before switching between Lovable and local edits, and review commits when syncing changes.

## License

No license has been selected yet. Until a license is added, do not assume others have permission to reuse or redistribute the project code. Third-party dependencies and assets remain subject to their own licenses.

## Acknowledgements

Built for the Ignite AI Buildathon screening project. Tools and libraries used should be listed accurately in the final submission and video.
