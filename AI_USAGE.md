# AI Usage Report

## Tools used

- **Claude (Anthropic)** — primary tool used throughout the project for code helps, debugging, and documentation.

---

## What I used AI for

### Planning
- Analysed the technical brief and broke it down into clear implementation steps
- Discussed whether a backend was necessary given iRail is a public API (concluded yes — concurrency, business logic ownership, and single response aggregation justify it)

### Backend
- Scaffolded the initial FastAPI app structure
- Implemented concurrent liveboard fetching using `asyncio.gather`
- Handled iRail's inconsistent single-item vs array responses
- Added fuzzy search using `thefuzz` as a fallback to substring matching

### Frontend
- Scaffolded the React component structure
- Implemented automatic dark/light theme detection via `prefers-color-scheme`

### Infrastructure
- Debugged Poetry not being found in the Docker build context
- Fixed frontend being tracked as a git submodule instead of a regular folder

### Documentation
- Wrote `backend/README.md`, `frontend/README.md`, and the root `README.md`

---

## What I accepted as-is
- The overall FastAPI app structure and endpoint design
- The concurrent fetch pattern using `asyncio.gather`
- The CSS variable approach for theming
- The mobile card layout structure
- Docker and docker-compose configuration

## What I reviewed and modified
- Fuzzy search threshold — tested different values and settled on 75% after trying real misspellings against the iRail station list
- Light theme colors — went through multiple iterations to find a tone that wasn't too bright
- Table column widths — adjusted percentages manually after seeing real data in the UI
- Error handling — added the no-internet case after request

## What I rejected
- Initial suggestion to use `fetch` instead of `axios` — kept axios for cleaner error handling
- A suggestion to add pagination — the 15-minute window keeps result sets small enough that pagination adds complexity without value
- Manual theme toggle button — went through several iterations before deciding automatic OS detection was the cleaner solution

---

## Summary

AI was used extensively throughout this project as a pair programming tool. Every piece of code was reviewed, understood, and in several cases modified before being used. The walkthrough session should reflect that — I can explain every decision, every trade-off, and make live changes to any part of the codebase.