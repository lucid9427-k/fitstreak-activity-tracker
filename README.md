# FitStreak Activity Tracker

Build FitStreak, a responsive, browser-only activity and habit tracker for students and anyone who wants to build consistent movement habits. Use React and JavaScript. Do not add accounts, login, backend, cloud database, Firebase, Supabase, GPS, or medical advice. Use sample data only.
Required features: add an activity with date, category, duration in whole minutes, energy after activity on a 1–5 scale, and optional note; persist it in browser LocalStorage; show newest-first history; allow editing and confirmed deletion; search/filter by activity and date; let users set a weekly active-minute goal; show weekly minutes, active days, goal progress, and activity charts; and display at least two messages based on actual saved data, including one using dates.
Make the first screen a polished dashboard. Use a desktop sidebar and mobile bottom navigation. Keep the structure simple and the calculations centralized so editing or deleting an entry updates every chart and statistic.
Add two selectable color schemes: (1) green and violet, inspired by the attached dashboard screenshot's dark background, rounded cards, and chart accents; (2) black and amber, with dark tokens #0D0D0D, #171717, #F2F2F2, #FF9F1C, #FFD166, and #B45309. Each scheme must have Light, Dark, and System modes, and the chosen scheme and mode must persist. Create readable light palettes for both schemes. Use CSS variables and check contrast for text.
Start with the dashboard shell and theme controls, then build the required features in sequence. Keep bonus features out until the required features work. Make sure the code has multiple comments and is easily understandable.

GitHub workflow:
- Connect this Lovable project to a GitHub repository(make a new one) and push the generated app code there.
- Keep the GitHub repository as the source of truth for code changes.
- Before making changes in a later Lovable session, check the connected repository for updates and sync the latest code first. Do not overwrite newer GitHub changes with an older Lovable copy.
- After making changes in Lovable, push or sync those changes back to the same repository.
- Tell me which files changed and whether the GitHub sync succeeded.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/fa5a3b05-e4ce-4fd3-bcf7-85da96ce98ae).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
