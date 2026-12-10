# FitStreak

**Move better. Build consistency. Stay active.**

FitStreak is a privacy-first activity tracker for students and anyone building consistent movement habits. It records activity, tracks a weekly goal, and summarizes progress in a responsive dashboard.

> FitStreak supports activity and habit tracking. It is not medical advice or a health assessment tool.

## Features

- Add, edit, and delete activity entries with date, category, duration, energy rating, and optional note.
- Review, search, and filter activity history.
- Track weekly minutes, active days, activity categories, and progress toward a personal weekly goal.
- View data-based activity insights.
- Choose Green + violet or Black + amber, each with Light, Dark, and System appearance modes.
- Save activity data locally in the browser without an account.

## Privacy and storage

Activity and preference data are stored in this browser's LocalStorage. There is no account or remote database in this project. LocalStorage is not encrypted and is limited to this browser and device; browser cleanup can remove it. Use fictional data for demonstrations and do not enter passwords or sensitive medical information.

## Technology

- TypeScript, React, and Vite
- TanStack Start and TanStack Router
- Tailwind CSS v4 and CSS theme variables
- Radix UI components and Lucide React icons
- Vitest and Testing Library

See `package.json` for the current dependency versions and scripts.

## Run locally

Clone this repository from its GitHub page, then open a terminal in the cloned `fitstreak-activity-tracker` directory. Install dependencies with Bun (the repository includes `bun.lock`):

```bash
bun install
bun run dev
```

Open the local address printed by Vite. To check the project, use:

```bash
bun run test
bun run lint
bun run build
```

If using npm instead, run `npm install`, then `npm run dev`, `npm run test`, `npm run lint`, or `npm run build`.

## Project layout

```text
src/
├── components/ui/   # Shared Radix-based interface components
├── lib/             # FitStreak data, date, validation, and calculation logic
├── routes/          # TanStack file routes and app shell
├── test/            # Unit and routing tests
├── router.tsx
└── styles.css       # Theme tokens and responsive styles
```

## Buildathon scope

The screening project demonstrates activity entry with validation, saved history, editing and deletion, search and filters, weekly goal/dashboard metrics, and insights driven by activity dates and saved data. It is designed for fictional sample data and local browser storage.

## GitHub and Lovable

The project is synchronized with GitHub for source control and local review. Let sync complete before switching between Lovable and local edits, and review the resulting commits.

## License

No license is currently included. Until a license is added, others should not assume they have permission to reuse or redistribute this project's code. Third-party packages and assets retain their own licenses.

## Acknowledgements

Built for the Ignite AI Buildathon screening project. Disclose the tools, dependencies, and AI assistance actually used in the final submission.
