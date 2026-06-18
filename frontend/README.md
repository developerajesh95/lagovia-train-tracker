# Lagovia Train Tracker — Frontend

A React web app that lets users search for Belgian train stations and see live departure information including delays, platform numbers, and cancellations.

---

## How to install and run locally

### Prerequisites
- Node.js 20+

### Without Docker

```bash
cd frontend
npm install
npm start
```

The app will open at `http://localhost:3000`.

### With Docker

```bash
docker build -t lagovia-frontend .
docker run -p 3000:3000 lagovia-frontend
```

> Make sure the backend is running on port 8000 before starting the frontend.

---

## Features

- **Live search** — results appear automatically after typing 3 or more characters
- **Debounced input** — API is called 300ms after you stop typing, not on every keystroke
- **Auto-refresh** — results update every 30 seconds without any interaction
- **Grouped by station** — when multiple stations match, each gets its own section
- **Delay indicator** — green for on time, red for delayed, strikethrough for canceled
- **Loading skeleton** — shimmer animation while fetching instead of a plain spinner
- **Empty state** — friendly message when no departures are found in the window
- **Mobile responsive** — table on desktop collapses into cards on smaller screens
- **Dark / Light theme** — automatically follows your OS preference, no manual toggle needed

---

## Project structure
src/
    App.js        # Main component — search logic, state, rendering
    App.css       # All styles with CSS variables for theming
public/
    index.html    # Favicon and meta tags
    manifest.json # PWA manifest
---

## Decisions and trade-offs

### Why React?
Matches the team's stated preference and is the natural fit for a dynamic, state-driven UI like this where results update frequently.

### Why axios over fetch?
Axios gives cleaner error handling — `err.response` is always structured, whereas native fetch requires manual status checking. For a small app it's a minor difference, but it keeps the error handling code readable.

### Debounce vs instant search
Triggering a search on every keystroke would fire unnecessary API calls. A 300ms debounce means the search only fires once the user has paused, keeping the backend load low. Combined with the 3-character minimum, most redundant calls are eliminated.

### Auto dark/light theme
Rather than adding a manual toggle button, the app reads the OS `prefers-color-scheme` media query and applies the correct theme automatically. This is the more modern approach and avoids UI clutter.

### Mobile cards instead of horizontal scroll
A horizontally scrolling table on mobile feels clunky. Collapsing each departure into a card gives a much cleaner experience on small screens, with the most important info (train, destination, delay) front and center.

### CSS variables for theming
All colors are defined as CSS custom properties on `:root[data-theme]`. Switching themes is a single attribute change on the document root — no re-renders, no JavaScript color logic.

### Known limitations
- No pagination — if a station has many departures in the window, all are shown. In practice the 15-minute filter keeps this small.
- No offline support — the app requires both the backend and iRail to be reachable.
- `create-react-app` ships with known vulnerabilities in dev tooling. These do not affect the production build but a migration to Vite would be the next step for a production project.

---

## Time spent

~4 hours total:
- 1.5 hour building the base UI and wiring up the API
- 1.5 hour adding debounce, auto-refresh, skeleton, empty state, and canceled styling
- 1 hour mobile layout, theme support, and Docker setup