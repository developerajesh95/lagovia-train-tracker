import React, {useState, useCallback, useEffect} from 'react';
import axios from 'axios';
import './App.css';

const API_BASE = 'http://localhost:8000';

export default function App() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [theme, setTheme] = useState('dark');

  const search = useCallback(async (q) => {
    if (q.length < 3) {
      setResults(null);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data } = await axios.get(`${API_BASE}/departures`, { params: { q } });
      setResults(data);
      setLastUpdated(new Date());
    } catch (err) {
      if (err.response?.status === 404) {
        setResults({ stations: [] });
        setError(null);
      } else {
        const msg = err.response?.data?.error?.message || 'Something went wrong.';
        setError(msg);
        setResults(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // toggle theme based on system preference
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    document.documentElement.setAttribute('data-theme', media.matches ? 'dark' : 'light');
    const listener = (e) => {
      document.documentElement.setAttribute('data-theme', e.matches ? 'dark' : 'light');
    };
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, []);

  // debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
    search(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, search]);
  
  
  // auto refresh every 30s if query is valid
  useEffect(() => {
    if (!query || query.length < 3) return;
    const interval = setInterval(() => {
      search(query);
    }, 30000);
    return () => clearInterval(interval);
  },[query, search]);

  const handleChange = (e) => {
    setQuery(e.target.value);
  };

  return (
    <div className="app">
      <div className="header">
        <span className="header-icon">🚆</span>
        <div>
          <h1>
            <span className="title-full">Lagovia Train Tracker</span>
            <span className="title-short">Train Tracker</span>
          </h1>
          <p className="subtitle">Search for a station to see departures in the next 15 minutes</p>
        </div>
      </div>

      <input
        className="search-input"
        type="text"
        placeholder="Type a station name (e.g. Bru, Gent, Ant...)"
        value={query}
        onChange={handleChange}
      />

      {query.length > 0 && query.length < 3 && (
        <p className="hint">Keep typing - need at least 3 characters</p>
      )}


      {loading && (
        <div className="skeleton">
          <div className="skeleton-title" />
          <div className="skeleton-row" />
          <div className="skeleton-row" />
          <div className="skeleton-row" />
        </div>
      )}

      {error && <p className="error">{error}</p>}

      {results && results.stations.length === 0 && (
        <div className="empty-state">
          <span className="empty-icon">🚉</span>
          <p>No departures in the next 15 minutes for <strong>"{query}"</strong></p>
          <p className="empty-sub">Try with a different station name</p>
        </div>
      )}

      {lastUpdated && (
        <p className="last-updated">Last updated: {lastUpdated.toLocaleTimeString()}</p>
      )}

      {results && results.stations.map((station) => (
        <div key={station.station_id} className="station-block">
          <h2>{station.station_name}</h2>

          {/* Desktop table */}
          <table className="desktop-table">
            <thead>
              <tr>
                <th>Train</th>
                <th>Destination</th>
                <th>Scheduled</th>
                <th>Delay</th>
                <th>Platform</th>
              </tr>
            </thead>
            <tbody>
              {station.departures.map((dep, i) => (
                <tr key={i} className={dep.canceled ? 'canceled' : ''}>
                  <td>{dep.train_number}</td>
                  <td>{dep.destination}</td>
                  <td>{new Date(dep.scheduled_departure).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                  <td className={dep.delay_minutes > 0 ? 'delayed' : 'on-time'}>
                    {dep.canceled ? '🚫 Canceled' : dep.delay_minutes > 0 ? `+${dep.delay_minutes} min` : 'On time'}
                  </td>
                  <td>{dep.platform}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile cards */}
          <div className="mobile-cards">
            {station.departures.map((dep, i) => (
              <div key={i} className={`mobile-card ${dep.canceled ? 'canceled-card' : ''}`}>
                <div className="mobile-card-header">
                  <span className="mobile-train">{dep.train_number}</span>
                  <span className={dep.delay_minutes > 0 ? 'delayed' : 'on-time'}>
                    {dep.canceled ? '🚫 Canceled' : dep.delay_minutes > 0 ? `+${dep.delay_minutes} min` : 'On time'}
                  </span>
                </div>
                <div className="mobile-card-body">
                  <span>🏁 {dep.destination}</span>
                  <span>🕐 {new Date(dep.scheduled_departure).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  <span>🚉 Platform {dep.platform}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}