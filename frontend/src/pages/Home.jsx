import { useState, useEffect, useCallback } from 'react';
import EventCard from '../components/EventCard';
import { useSocket } from '../context/SocketContext';

const Home = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // What the user is typing (controlled inputs) ...
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  // ... and what was actually submitted (so we do not call the API on every keystroke)
  const [applied, setApplied] = useState({ search: '', date: '' });

  const { socket } = useSocket();

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (applied.search) params.append('search', applied.search);
      if (applied.date) params.append('date', applied.date);

      const res = await fetch(`/api/events?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to fetch events.');
      setEvents(data.events);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [applied]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // Real-time updates via Socket.IO: join the "list" room while this page is open
  useEffect(() => {
    if (!socket) return;

    const join = () => socket.emit('joinList');
    if (socket.connected) join();
    socket.on('connect', join); // re-join automatically after a reconnect

    const handleSeatUpdate = ({ eventId, categoryName, availableSeats }) => {
      setEvents((prev) =>
        prev.map((event) =>
          event._id !== eventId
            ? event
            : {
                ...event,
                categories: event.categories.map((cat) =>
                  cat.categoryName === categoryName ? { ...cat, availableSeats } : cat
                ),
              }
        )
      );
    };
    const handleEventDeleted = ({ eventId }) =>
      setEvents((prev) => prev.filter((event) => event._id !== eventId));

    socket.on('seatUpdated', handleSeatUpdate);
    socket.on('eventDeleted', handleEventDeleted);

    return () => {
      socket.emit('leaveList');
      socket.off('connect', join);
      socket.off('seatUpdated', handleSeatUpdate);
      socket.off('eventDeleted', handleEventDeleted);
    };
  }, [socket]);

  const handleSearch = (e) => {
    e.preventDefault();
    setApplied({ search: search.trim(), date: dateFilter });
  };

  const handleClear = () => {
    setSearch('');
    setDateFilter('');
    setApplied({ search: '', date: '' });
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
        <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
        <button type="submit" className="btn-primary">Search</button>
        {(search || dateFilter || applied.search || applied.date) && (
          <button type="button" className="btn-primary" onClick={handleClear} style={{ background: '#475569' }}>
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
