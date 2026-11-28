import { useState, useEffect, useCallback } from 'react';
import EventCard from '../components/EventCard';
import { useSocket } from '../context/SocketContext';

const Home = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const { socket } = useSocket();

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (dateFilter) params.append('date', dateFilter);

      const res = await fetch(`/api/events?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to fetch events.');
      setEvents(data.events);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, dateFilter]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // Real-time seat updates via Socket.IO
  useEffect(() => {
    if (!socket) return;

    const handleSeatUpdate = ({ eventId, categoryName, availableSeats }) => {
      setEvents((prev) =>
        prev.map((event) => {
          if (event._id !== eventId) return event;
          return {
            ...event,
            categories: event.categories.map((cat) =>
              cat.categoryName === categoryName
                ? { ...cat, availableSeats }
                : cat
            ),
          };
        })
      );
    };

    socket.on('seatUpdated', handleSeatUpdate);
    return () => socket.off('seatUpdated', handleSeatUpdate);
  }, [socket]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchEvents();
  };

  const handleClear = () => {
    setSearch('');
    setDateFilter('');
  };

  return (
    <div>
      <h1 className="page-title">🎟 Upcoming Events</h1>
      <p className="page-subtitle">Browse and book tickets for the hottest events near you.</p>

      <form className="search-bar" onSubmit={handleSearch}>
        <input
          type="text"
          placeholder="Search by title or location…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
        />
        <button type="submit" className="btn-primary">Search</button>
        {(search || dateFilter) && (
          <button type="button" className="btn-primary" onClick={handleClear}
            style={{ background: '#475569' }}>
            Clear
          </button>
        )}
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="loading-text">Loading events…</p>
      ) : events.length === 0 ? (
        <p className="empty-state">No events found. Try a different search.</p>
      ) : (
        <div className="events-grid">
          {events.map((event) => (
            <EventCard key={event._id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Home;
