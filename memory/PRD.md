# FocusFlow — PRD

## Overview
FocusFlow is a premium, offline-first productivity app for Android (Expo / React Native) that also works on the web. It combines Pomodoro, focus mode, daily planner, todos, notes, alarms, stopwatch, and productivity analytics in a single beautifully crafted experience using an emerald/forest theme.

## v1 Scope (Local-first)
- 5 bottom-tab screens: Dashboard, Daily Planner, Todo, Notes, Settings
- Modal/stack screens: Pomodoro, Alarm, Stopwatch, Focus Mode, Analytics
- Light + Dark themes with a System option
- All data persisted locally via AsyncStorage (works on Android + web)
- Local notifications scheduling for alarms and pomodoro completion (mobile)
- Haptics on key interactions (mobile only)
- Custom SVG charts (no third-party chart library) — bar, pie, line

## Key Features
1. **Dashboard** — greeting, today date, current streak, progress ring (today's task completion), quick action grid (8 actions), today's tasks preview, recent notes.
2. **Daily Planner** — create/edit/delete tasks with priority (low/med/high), estimate, description; inline per-task timer; complete toggle; Today/All/Completed filter.
3. **Todo** — quick capture with categories, search, completion toggle.
4. **Notes** — title + content, tags, pinning, search across title/content/tags.
5. **Alarm** — multiple alarms with hour/minute, label, repeat (Once/Daily/Weekdays/Weekends), enable/disable switch, scheduled local notifications (Android).
6. **Stopwatch** — start/pause/reset with millisecond precision, laps with fastest/slowest highlights, recent session history.
7. **Pomodoro** — circular progress ring, focus + short + long break cycles, rounds indicator, customizable durations, logs completed sessions.
8. **Focus Mode** — full-screen immersive lock with emerald background, large clock, countdown progress, end-session confirmation, in-app notification suppression (system DND requires user action).
9. **Analytics** — productivity score, streaks, consistency %, completed tasks, focus time, pomodoros, missed days; bar/pie/line charts; week/month/quarter/year ranges.
10. **Settings** — theme (system/light/dark), pomodoro defaults, notifications/haptics/sound toggles, clear all data.

## Tech
- Expo SDK 54, expo-router (file-based)
- React 19, React Native 0.81
- `react-native-svg` for charts + progress rings
- `expo-notifications` for local alarms / pomodoro completion (mobile)
- `expo-keep-awake` to keep screen on during active timers
- `expo-haptics` for tactile feedback
- AsyncStorage (via `@/src/utils/storage`) for offline-first persistence
- React Context + useReducer-style state in `src/store/AppContext.tsx`

## Future Roadmap
- Supabase auth + cloud sync (already designed in data model with sync_status / updated_at)
- True system-level Do Not Disturb on Android (bare workflow native module)
- Bundled custom sounds and per-alarm sound selection
- Task categories, tags, due-date picker, drag-to-reorder
- Web-specific sidebar nav on wide viewports
