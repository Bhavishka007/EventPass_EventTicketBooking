import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const BookingHistory = () => {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelMsg, setCancelMsg] = useState('');

  const fetchBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/bookings/my', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not fetch bookings.');
      setBookings(data.bookings);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [token]);

  const handleCancel = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    setCancellingId(bookingId);
    setCancelMsg('');
    try {
      const res = await fetch(`/api/bookings/${bookingId}/cancel`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Cancellation failed.');
      setCancelMsg('Booking cancelled successfully.');
      // Refresh list
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? { ...b, status: 'cancelled' } : b))
      );
    } catch (err) {
      setCancelMsg(`Error: ${err.message}`);
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) return <p className="loading-text">Loading your bookings…</p>;

  return (
    <div>
      <h1 className="page-title">📋 My Bookings</h1>
      <p className="page-subtitle">All your ticket bookings in one place.</p>

      {error && <div className="alert alert-error">{error}</div>}
      {cancelMsg && (
        <div className={`alert ${cancelMsg.startsWith('Error') ? 'alert-error' : 'alert-success'}`}>
          {cancelMsg}
        </div>
      )}

      {bookings.length === 0 ? (
        <p className="empty-state">You haven&apos;t booked any tickets yet.</p>
      ) : (
        <div className="bookings-list">
          {bookings.map((booking) => {
            const event = booking.eventId;
            const eventDate = event?.date
              ? new Date(event.date).toLocaleDateString('en-IN', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })
              : '—';

            return (
              <div key={booking._id} className="booking-card">
                <div className="booking-card-info">
                  <h4>{event?.title || 'Event Deleted'}</h4>
                  <p>📅 {eventDate} &nbsp;|&nbsp; 📍 {event?.location || '—'}</p>
                  <p>
                    🎫 {booking.categoryName} &times; {booking.ticketsBooked} &nbsp;|&nbsp;
                    💰 ₹{booking.totalAmount}
                  </p>
                  <p className="booking-code">Code: {booking.bookingCode}</p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.75rem' }}>
                  <span className={`status-badge status-${booking.status}`}>
                    {booking.status}
                  </span>
                  {booking.status === 'confirmed' && (
                    <button
                      className="btn-danger"
                      onClick={() => handleCancel(booking._id)}
                      disabled={cancellingId === booking._id}
                    >
                      {cancellingId === booking._id ? 'Cancelling…' : 'Cancel'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default BookingHistory;
