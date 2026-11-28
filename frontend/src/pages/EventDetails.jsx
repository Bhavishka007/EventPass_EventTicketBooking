import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const EventDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, token, user } = useAuth();
  const { socket } = useSocket();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  // Real-time seat updates
  useEffect(() => {
    if (!socket) return;

    const handleSeatUpdate = ({ eventId, categoryName, availableSeats }) => {
      if (eventId !== id) return;
      setEvent((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          categories: prev.categories.map((cat) =>
            cat.categoryName === categoryName
              ? { ...cat, availableSeats }
              : cat
          ),
        };
      });
    };

    socket.on('seatUpdated', handleSeatUpdate);
    return () => socket.off('seatUpdated', handleSeatUpdate);
  }, [socket, id]);

  const handleBooking = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setBookingLoading(true);
    setBookingError('');
    setBookingSuccess('');

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ eventId: id, categoryName: selectedCategory, ticketsBooked }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Booking failed.');
      setBookingSuccess(`🎉 Booking Confirmed! Your booking code: ${data.booking.bookingCode}`);
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) return <p className="loading-text">Loading event details…</p>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!event) return null;

  const selectedCat = event.categories?.find((c) => c.categoryName === selectedCategory);

  const eventDate = new Date(event.date).toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="event-details">
      <h2>{event.title}</h2>
      <div className="event-details-meta">
        <div>📅 {eventDate}</div>
        <div>📍 {event.location}</div>
        {event.organiserId?.name && <div>🎤 Organised by {event.organiserId.name}</div>}
        <div style={{ marginTop: '1rem', color: '#cbd5e1' }}>{event.description}</div>
      </div>

      <div className="categories-section">
        <h4>🎫 Ticket Categories</h4>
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

      {/* Booking form – only for attendees */}
      {isAuthenticated && user?.role === 'attendee' && (
        <div className="booking-form">
          <h4>📌 Book Your Tickets</h4>
          {bookingSuccess && <div className="alert alert-success">{bookingSuccess}</div>}
          {bookingError && <div className="alert alert-error">{bookingError}</div>}

          <form onSubmit={handleBooking}>
            <div className="form-group">
              <label>Select Category</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                {event.categories?.map((cat) => (
                  <option
                    key={cat.categoryName}
                    value={cat.categoryName}
                    disabled={cat.availableSeats === 0}
                  >
                    {cat.categoryName} – ₹{cat.price}{cat.availableSeats === 0 ? ' (Sold Out)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Number of Tickets</label>
              <input
                type="number"
                min="1"
                max={selectedCat?.availableSeats || 1}
                value={ticketsBooked}
                onChange={(e) => setTicketsBooked(Number(e.target.value))}
              />
            </div>

            {selectedCat && (
              <p style={{ color: '#94a3b8', marginBottom: '1rem', fontSize: '0.9rem' }}>
                Total: <strong style={{ color: '#34d399' }}>
                  ₹{selectedCat.price * ticketsBooked}
                </strong>
              </p>
            )}

            <button
              type="submit"
              className="btn-primary"
              disabled={bookingLoading || selectedCat?.availableSeats === 0}
            >
              {bookingLoading ? 'Processing…' : 'Confirm Booking'}
            </button>
          </form>
        </div>
      )}

      {!isAuthenticated && (
        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <button className="btn-primary" onClick={() => navigate('/login')}>
            Login to Book Tickets
          </button>
        </div>
      )}
    </div>
  );
};

export default EventDetails;
