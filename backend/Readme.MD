# Lagovia Train Tracker — Backend

A FastAPI backend that aggregates live train departure data from the [iRail API](https://docs.irail.be/) and exposes a single clean endpoint for station search. Built as part of the Digital Product School Engineering Track Technical Challenge.

---

## How to install and run locally

### Prerequisites
- Python 3.13+
- [Poetry](https://python-poetry.org/docs/#installation)

### Without Docker

```bash
cd backend
poetry install
poetry run uvicorn src.main:app --reload --port 8000
```

The API is now available at `http://localhost:8000`.

### With Docker

```bash
docker build -t lagovia-backend .
docker run -p 8000:8000 lagovia-backend
```

---

## API Reference

### `GET /departures?q={query}`

Returns upcoming departures within the next 15 minutes from all stations whose name matches the query — either as a substring or via fuzzy matching.

**Query parameters**

| Parameter | Type   | Required | Description                        |
|-----------|--------|----------|------------------------------------|
| `q`       | string | Yes      | Station name substring (≥ 3 chars) |

### Success response `200`

```json
{
  "query": "Bru",
  "generated_at": "2024-06-01T12:00:00+00:00",
  "window_minutes": 15,
  "station_count": 2,
  "stations": [
    {
      "station_id": "BE.NMBS.008814001",
      "station_name": "Brussel-Zuid/Bruxelles-Midi",
      "departures": [
        {
          "train_number": "IC532",
          "destination": "Antwerp-Central",
          "scheduled_departure": "2024-06-01T12:05:00+00:00",
          "delay_minutes": 2,
          "platform": "3",
          "canceled": false
        }
      ]
    }
  ]
}
```

### Error responses

**400 — Query too short**
```json
{
  "error": {
    "code": "QUERY_TOO_SHORT",
    "message": "Query must be at least 3 characters. Got 2."
  }
}
```

**404 — No matching stations**
```json
{
  "error": {
    "code": "NO_STATIONS_FOUND",
    "message": "No stations found matching 'xyz'."
  }
}
```

**503 — iRail unreachable**
```json
{
  "error": {
    "code": "IRAIL_UNAVAILABLE",
    "message": "Could not reach iRail: ..."
  }
}
```

### `GET /health`

```json
{ "status": "ok" }
```

---

## Decisions and trade-offs

### Why FastAPI + Python?
Mirrors the team's stated preference and fits naturally with the async-first nature of the task — multiple iRail liveboards need to be fetched concurrently per search request.

### Why Poetry?
Poetry manages dependencies and virtual environments cleanly without polluting the system Python. Adding a dependency is a single `poetry add` command and the `poetry.lock` file guarantees reproducible installs across machines and inside Docker.

### Concurrency
All liveboard fetches are fired concurrently using `asyncio.gather`. A query like "Bru" can match 10+ stations — sequential fetching would stack up RTTs and make the API feel slow. Concurrent fetching keeps total latency close to a single request's round trip time regardless of how many stations match.

### Station search strategy
iRail's `/stations/` endpoint returns all ~600 Belgian stations in a single call. Rather than making one search request per letter typed, the full list is fetched once and filtered in-memory. The list is small (~60 KB) so this is fast. Substring matching is tried first; fuzzy matching (via `thefuzz`) is used as a fallback with a threshold of 75% similarity — this handles common misspellings like "Antverpen" finding "Antwerpen-Centraal".

### Departure window
The 15-minute window is applied against the scheduled departure time, not `scheduled + delay`. This matches what a real departure board shows — the board lists the scheduled time and shows delay separately, which is exactly what thisx

---


## Time spent

~3 hours total:
- 30 min reading iRail docs and understanding response shapes
- 1.5 hours writing and testing the FastAPI app including fuzzy search
- 1 hour Docker setup, debugging, and writing documentation