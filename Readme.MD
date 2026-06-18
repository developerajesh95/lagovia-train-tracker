# Lagovia Train Tracker

> "The trains are always late and citizens want to know exactly how late."

A fullstack web application built for the Digital Product School Engineering Track Technical Challenge. It lets users search for Belgian train stations and see live upcoming departures with real-time delay information, powered by the [iRail API](https://docs.irail.be/).

---

## Project structure
lagovia-train-tracker/
    backend/        # FastAPI backend — station search + departure aggregation
    frontend/       # React frontend — live search UI with dark/light theme
    docker-compose.yml
    README.md

---

## Quick start (recommended)

The easiest way to run the full stack is with Docker Compose.

### Prerequisites
- [Docker](https://www.docker.com/products/docker-desktop)
- [Docker Compose](https://docs.docker.com/compose/)

### Run

```bash
git clone https://github.com/your-username/lagovia-train-tracker.git
cd lagovia-train-tracker
docker-compose up --build
```

| Service  | URL                      |
|----------|--------------------------|
| Frontend | http://localhost:3000    |
| Backend  | http://localhost:8000    |
| API Docs | http://localhost:8000/docs |

---

## Running without Docker

See the individual READMEs for local setup:
- [Backend README](./backend/README.md)
- [Frontend README](./frontend/README.md)

---

## How it works
User types "Bru"
→ Frontend debounces 300ms
→ GET /departures?q=Bru
→ Backend fetches all ~600 stations from iRail
→ Filters by substring or fuzzy match
→ Fetches liveboards for all matching stations concurrently
→ Filters departures to next 15 minutes
→ Returns clean JSON
→ Frontend renders grouped by station, auto-refreshes every 30s

---

## Features

### Backend
- Single endpoint `GET /departures?q=` with full error shape documentation
- Concurrent liveboard fetches via `asyncio.gather`
- Substring + fuzzy search (handles misspellings like "Antverpen" → "Antwerpen-Centraal")
- Strict input validation — queries under 3 characters return an explicit error
- Defensive parsing for iRail's inconsistent single-item vs array responses

### Frontend
- Live search with 3-character minimum and 300ms debounce
- Results grouped and labelled by station
- Delay shown in minutes — green for on time, red for delayed, canceled clearly marked
- Shimmer skeleton while loading
- Auto-refresh every 30 seconds
- Mobile responsive — table on desktop, cards on mobile
- Automatic dark/light theme based on OS preference

---

## Tech stack

| Layer     | Technology          | Reason                                              |
|-----------|---------------------|-----------------------------------------------------|
| Backend   | Python + FastAPI    | Async-first, matches team preference                |
| Packaging | Poetry              | Clean dependency management, reproducible installs  |
| Frontend  | React               | Matches team preference, natural fit for dynamic UI |
| HTTP      | httpx (backend)     | Async HTTP client for concurrent iRail fetches      |
| HTTP      | axios (frontend)    | Cleaner error handling than native fetch            |
| Search    | thefuzz             | Fuzzy station name matching                         |
| Infra     | Docker + Compose    | Single command to run the full stack                |

---

## Decisions and trade-offs

### Why a backend at all?
The iRail API is public and CORS-friendly, so calling it directly from React is technically possible. However a backend adds real value here:
- A single search can match 10+ stations, each requiring a separate liveboard fetch. The backend fires all of these concurrently and returns one clean response to the frontend.
- Business logic (15-minute filter, fuzzy matching, input validation) lives in one place rather than being scattered across client-side code.
- The API shape is fully owned and documented, making the frontend easier to build and test independently.

### Fuzzy search
Substring matching is tried first. If no match is found via substring, fuzzy matching kicks in with a 75% similarity threshold using the Levenshtein distance algorithm. This catches common misspellings without returning unrelated stations.

### Departure window
Applied against the scheduled time, not scheduled + delay. This is consistent with how real departure boards work — the board shows the scheduled time and delay separately.

### Known limitations
- No caching on the backend — every request fetches fresh from iRail. A Redis layer would be the next step.
- iRail rate limit is 3 req/s per IP. High-traffic use could hit this.
- `create-react-app` has known dev-tooling vulnerabilities. A Vite migration would be the right move for production.

---

## Time spent

~9 hours total across one week:
- 1 hour reading the brief and iRail docs
- 3.5 hours building and testing the backend
- 4.5 hours building the frontend and Docker setup and testing

---

## AI usage report

See [AI_USAGE.md](./AI_USAGE.md).
