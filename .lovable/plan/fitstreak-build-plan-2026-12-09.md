# FitStreak build plan

## Goal
Build FitStreak as a responsive, browser-only activity and habit dashboard for students and anyone building consistent movement habits.

## Build sequence
1. Replace the home placeholder with a polished dashboard shell, desktop sidebar, mobile bottom navigation, and persistent color-scheme/mode controls.
2. Add understandable activity entry, editing, confirmed deletion, date/category/duration/energy/note fields, and newest-first history with search and date filtering.
3. Persist entries and weekly-minute goal in LocalStorage; centralize week calculations and derived statistics so every change refreshes all dashboard views.
4. Add weekly minutes, active days, goal progress, activity charts, and at least two insights based on saved entries, including a date-based message.
5. Add concrete tests for the centralized calculations, verify the live app, inspect route metadata and current build logs, and commit the finished changes.

## Design and implementation
- Use React with plain JavaScript syntax inside the existing TanStack Start route, and keep the first requested experience at `/`.
- Define semantic CSS variables for two palettes (green/violet and black/amber), each with light, dark, and system modes; persist the user's choices.
- Use realistic starter sample activities stored in the browser on first visit, with all subsequent dashboard results calculated from saved entries.
- Keep all features client-side; do not add accounts, server data, external tracking, or bonus features.

## GitHub
GitHub repository creation/connection and provider-side synchronization require the project owner's Lovable settings; report that boundary and whether a connection can be verified from this workspace.
