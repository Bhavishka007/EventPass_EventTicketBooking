import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const MAX_TICKETS = 10; // same limit as the backend

const EventDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, authFetch, user } = useAuth();
  const { socket, connected } = useSocket();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [eventRemoved, setEventRemoved] = useState(false);

  // Booking form state
  const [selectedCategory, setSelectedCategory] = useState('');
  const [ticketsBooked, setTicketsBooked] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');

  useEffect(() => {
    const fetchEvent = async () => {
      setLoading(true);
      setError('');
      setEventRemoved(false);
      try {
        const res = await fetch(`/api/events/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Event not found.');
        setEvent(data.event);
        if (data.event.categories?.length > 0) {
          setSelectedCategory(data.event.categories[0].categoryName);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchEvent();
  }, [id]);

  // Real-time seat updates: join this event's room while the page is open
  useEffect(() => {
    if (!socket) return;

    const join = () => socket.emit('joinEvent', id);
    if (socket.connected) join();
    socket.on('connect', join); // re-join automatically after a reconnect

    const handleSeatUpdate = ({ eventId, categoryName, availableSeats }) => {
      if (eventId !== id) return;
      setEvent((prev) =>
        prev
          ? {
              ...prev,
              categories: prev.categories.map((cat) =>
                cat.categoryName === categoryName ? { ...cat, availableSeats } : cat
              ),
            }
          : prev
      );
    };
    const handleDeleted = ({ eventId }) => {
      if (eventId === id) setEventRemoved(true);
    };

    socket.on('seatUpdated', handleSeatUpdate);
    socket.on('eventDeleted', handleDeleted);

    return () => {
      socket.emit('leaveEvent', id);
      socket.off('connect', join);
      socket.off('seatUpdated', handleSeatUpdate);
      socket.off('eventDeleted', handleDeleted);
    };
  }, [socket, id]);

  const selectedCat = event?.categories?.find((c) => c.categoryName === selectedCategory);
  const maxTickets = Math.max(1, Math.min(MAX_TICKETS, selectedCat?.availableSeats || 1));

  // If seats drop live (someone else booked) keep the ticket count valid
  useEffect(() => {
    if (ticketsBooked > maxTickets) setTicketsBooked(maxTickets);
  }, [maxTickets, ticketsBooked]);

  const handleBooking = async (e) => {
    e.preventDefault();
    setBookingLoading(true);
    setBookingError('');
    setBookingSuccess('');

    try {
      const res = await authFetch('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({ eventId: id, categoryName: selectedCategory, ticketsBooked }),
      });
      const data = await res.json();
      if (res.status === 401) {
        navigate('/login', { state: { from: { pathname: `/events/${id}` } } });
        return;
      }
      if (!res.ok) throw new Error(data.message || 'Booking failed.');
      setBookingSuccess(`🎉 Booking Confirmed! Your booking code: ${data.booking.bookingCode}`);
      setTicketsBooked(1);
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) return <p className="loading-text">Loading event details…</p>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!event) return null;

  const eventDate = new Date(event.date).toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="event-details">
      <h2>{event.title}</h2>

      {eventRemoved && (
        <div className="alert alert-error">
          This event has just been removed by the organiser. <Link to="/">Back to events</Link>
        </div>
      )}

      <div className="event-details-meta">
        <div>📅 {eventDate}</div>
        <div>📍 {event.location}</div>
        {event.organiserId?.name && <div>🎤 Organised by {event.organiserId.name}</div>}
        <div style={{ marginTop: '1rem', color: '#cbd5e1' }}>{event.description}</div>
      </div>

      <div className="categories-section">
        <h4>
          🎫 Ticket Categories{' '}
          <span className={`live-badge ${connected ? 'live-on' : 'live-off'}`}>
            {connected ? '● Live' : '○ Offline'}
          </span>
        </h4>
        {event.categories?.map((cat) => (
          <div key={cat.categoryName} className="category-row">
            <span className="cat-name">{cat.categoryName}</span>
            <span className="cat-price">₹{cat.price}</span>
            <span>
              {cat.availableSeats === 0 ? (
                <span className="seats-none">Sold Out</span>
              ) : cat.availableSeats <= 10 ? (
                <span className="seats-low">{cat.availableSeats} left</span>
              ) : (
                <span style={{ color: '#94a3b8' }}>{cat.availableSeats} available</span>
              )}
            </span>
          </div>
        ))}
      </div>

      {/* Booking form – only for logged-in attendees */}
      {isAuthenticated && user?.role === 'attendee' && !eventRemoved && (
        <div className="booking-form">
          <h4>📌 Book Your Tickets</h4>
          {bookingSuccess && (
            <div className="alert alert-success">
              {bookingSuccess} — <Link to="/bookings">view my bookings</Link>
            </div>
          )}
          {bookingError && <div className="alert alert-error">{bookingError}</div>}

          <form onSubmit={handleBooking}>
            <div className="form-group">
              <label>Select Category</label>
              <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}>
                {event.categories?.map((cat) => (
                  <option key={cat.categoryName} value={cat.categoryName} disabled={cat.availableSeats === 0}>
                    {cat.categoryName} – ₹{cat.price}
                    {cat.availableSeats === 0 ? ' (Sold Out)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Number of Tickets (max {maxTickets})</label>
              <input
                type="number"
                min="1"
                max={maxTickets}
                value={ticketsBooked}
                onChange={(e) =>
                  setTicketsBooked(Math.min(maxTickets, Math.max(1, Math.floor(Number(e.target.value)) || 1)))
                }
              />
            </div>

            {selectedCat && (
              <p style={{ color: '#94a3b8', marginBottom: '1rem', fontSize: '0.9rem' }}>
                Total: <strong style={{ color: '#34d399' }}>₹{selectedCat.price * ticketsBooked}</strong>
              </p>
            )}

            <button
              type="submit"
              className="btn-primary"
              disabled={bookingLoading || !selectedCat || selectedCat.availableSeats === 0}
            >
              {bookingLoading ? 'Processing…' : 'Confirm Booking'}
            </button>
          </form>
        </div>
      )}

      {isAuthenticated && user?.role !== 'attendee' && (
        <p className="empty-state">Only attendee accounts can book tickets.</p>
      )}

      {!isAuthenticated && (
        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <button
            className="btn-primary"
            onClick={() => navigate('/login', { state: { from: { pathname: `/events/${id}` } } })}
          >
            Login to Book Tickets
          </button>
        </div>
      )}
    </div>
  );
};

export default EventDetails;
