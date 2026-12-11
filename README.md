# FitStreak

**Move better. Build consistency. Stay active.**

FitStreak is a privacy-first activity tracker for students and anyone building consistent movement habits. It records activity, tracks a weekly goal, and summarizes progress in a responsive dashboard.

> FitStreak supports activity and habit tracking. It is not medical advice or a health assessment tool.

## Features

- Add, edit, and delete activity entries with date, category, duration, energy rating, and optional note.
- Review, search, and filter activity history.
- Track weekly minutes, active days, activity categories, and progress toward a personal weekly goal.
- See smart alerts that update as the data changes, including an inactivity alert after 3 or more days without activity (based on dates) and a minutes-short-of-goal alert.
- Start with an empty log, then load sample data or clear all activities from the Your data section.
- Choose Graphite + blue or Black + amber, each with Light, Dark, and System appearance modes.
- See a 14-day streak chain with a current-streak count and intensity-coded activity days.
- Use focused views for Overview, Activity log, Weekly goal, and Appearance/data instead of one long dashboard.
- Save activity data locally in the browser without an account.

## Privacy and storage

Activity and preference data are stored in this browser's LocalStorage. There is no account or remote database in this project. LocalStorage is not encrypted and is limited to this browser and device; browser cleanup can remove it. Use fictional data for demonstrations and do not enter passwords or sensitive medical information.

## AI tools and libraries used

AI tools were used to build this project, and every tool is listed here:

- **Lovable** generated the initial TanStack Start scaffold and the first version of the app.
- **Claude (Anthropic)** helped with planning, code review, and later fixes: date-based smart alerts, validation of saved data, sample-data controls, and tests.

Libraries (see `package.json` for versions): React, TanStack Start and Router, Tailwind CSS, Radix UI, Lucide React, `@fontsource-variable/space-grotesk`, `@fontsource-variable/instrument-sans`, date-fns, Vitest and Testing Library. Each library keeps its own license.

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

## GitHub Pages deployment

The repository includes a GitHub Actions workflow for the browser-only live demo. Its Pages build disables Nitro deployment and publishes only the prerendered `dist/client` directory to GitHub Pages; FitStreak uses no server, account system, remote database, or API for user data.

After pushing to `main`, enable **Settings → Pages → GitHub Actions** in the repository. The live site will be available at:

`https://lucid9427-k.github.io/fitstreak-activity-tracker/`

The workflow sets the repository base path only in CI, so local development continues to use the normal localhost URL.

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

Built for the Ignite AI Buildathon screening project. The tools, dependencies, and AI assistance used are listed in the AI tools and libraries section above.
