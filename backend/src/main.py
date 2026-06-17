import asyncio
import time
from datetime import datetime, timezone

import httpx
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from thefuzz import fuzz

app = FastAPI(title="Lagovia Train Tracker", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)

IRAIL_BASE = "https://api.irail.be/v1"
DEPARTURE_WINDOW_SECONDS = 15 * 60  # 15 minutes


def error_response(status: int, code: str, message: str):
    return JSONResponse(
        status_code=status,
        content={"error": {"code": code, "message": message}},
    )


async def fetch_stations(client: httpx.AsyncClient, query: str) -> list[dict]:
    """Fetch all stations and filter by substring or fuzzy match (case-insensitive)."""
    resp = await client.get(
        f"{IRAIL_BASE}/stations/",
        params={"format": "json", "lang": "en"},
        timeout=10,
    )
    resp.raise_for_status()
    data = resp.json()
    stations = data.get("station", [])
    # iRail returns a single dict when there is only one station; normalise to list
    if isinstance(stations, dict):
        stations = [stations]
    query_lower = query.lower()
    results = []
    for s in stations:
        name = s.get("standardname", s.get("name", "")).lower()
        if query_lower in name:
            results.append(s)
        elif fuzz.partial_ratio(query_lower, name) >= 75:
            results.append(s)
    return results


async def fetch_liveboard(client: httpx.AsyncClient, station_id: str) -> dict | None:
    """Fetch live departures for a single station by its iRail id."""
    try:
        resp = await client.get(
            f"{IRAIL_BASE}/liveboard/",
            params={"id": station_id, "arrdep": "departure", "format": "json", "lang": "en"},
            timeout=10,
        )
        resp.raise_for_status()
        return resp.json()
    except Exception:
        return None


def filter_departures(departures: list[dict], now_ts: int) -> list[dict]:
    """Keep only departures scheduled within the next 15 minutes from now."""
    cutoff = now_ts + DEPARTURE_WINDOW_SECONDS
    result = []
    for dep in departures:
        scheduled_ts = int(dep.get("time", 0))
        if now_ts <= scheduled_ts <= cutoff:
            delay_seconds = int(dep.get("delay", 0))
            result.append({
                "train_number": dep.get("vehicleinfo", {}).get("shortname", dep.get("vehicle", "")),
                "destination": dep.get("station", ""),
                "scheduled_departure": datetime.fromtimestamp(scheduled_ts, tz=timezone.utc).isoformat(),
                "delay_minutes": delay_seconds // 60,
                "platform": dep.get("platform", "?"),
                "canceled": bool(int(dep.get("canceled", 0))),
            })
    return result


@app.get("/departures")
async def get_departures(q: str = Query(..., description="Station name substring (min 3 chars)")):
    # --- Input validation ---
    q = q.strip()
    if len(q) < 3:
        return error_response(
            400,
            "QUERY_TOO_SHORT",
            f"Query must be at least 3 characters. Got {len(q)}.",
        )

    now_ts = int(time.time())

    async with httpx.AsyncClient() as client:
        # Step 1: find matching stations
        try:
            stations = await fetch_stations(client, q)
        except httpx.ConnectError:
            return error_response(503, "NO_INTERNET", "No internet connection. Please check your network and try again.")
        except httpx.TimeoutException:
            return error_response(503, "REQUEST_TIMEOUT", "The request to iRail timed out. Please try again.")
        except Exception as exc:
            return error_response(503, "IRAIL_UNAVAILABLE", f"Could not reach iRail: {exc}")

        if not stations:
            return JSONResponse(
                status_code=404,
                content={
                    "error": {
                        "code": "NO_STATIONS_FOUND",
                        "message": f"No stations found matching '{q}'.",
                    }
                },
            )

        # Step 2: fetch liveboards for all matching stations concurrently
        tasks = [fetch_liveboard(client, s["id"]) for s in stations]
        liveboards = await asyncio.gather(*tasks)

    # Step 3: build response, filter to 15-minute window
    results = []
    for station, liveboard in zip(stations, liveboards):
        if liveboard is None:
            continue
        raw_deps = liveboard.get("departures", {}).get("departure", [])
        if isinstance(raw_deps, dict):
            raw_deps = [raw_deps]
        filtered = filter_departures(raw_deps, now_ts)
        if filtered:
            results.append({
                "station_id": station["id"],
                "station_name": station.get("standardname", station.get("name", "")),
                "departures": filtered,
            })

    return {
        "query": q,
        "generated_at": datetime.fromtimestamp(now_ts, tz=timezone.utc).isoformat(),
        "window_minutes": 15,
        "station_count": len(results),
        "stations": results,
    }


@app.get("/health")
async def health():
    return {"status": "ok"}