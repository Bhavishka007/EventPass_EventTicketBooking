import { Link } from 'react-router-dom';

/**
 * EventCard – Displays a summary card for a single event.
 * Props:
 *   event: Event object (with categories array)
 */
const EventCard = ({ event }) => {
  const totalAvailable = event.categories
    ? event.categories.reduce((sum, c) => sum + c.availableSeats, 0)
    : 0;

  const eventDate = new Date(event.date).toLocaleDateString('en-IN', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="event-card">
      <h3>{event.title}</h3>
      <div className="event-card-meta">
        <span>📅 {eventDate}</span>
        <span>📍 {event.location}</span>
        {event.organiserId?.name && (
          <span>🎤 By {event.organiserId.name}</span>
        )}
      </div>

      <div className="event-card-categories">
        {event.categories?.map((cat) => (
          <span key={cat.categoryName} className="category-badge">
            {cat.categoryName} – ₹{cat.price}
          </span>
        ))}
      </div>

      <div>
        {totalAvailable === 0 ? (
          <span className="seats-none">🚫 Sold Out</span>
        ) : totalAvailable <= 10 ? (
          <span className="seats-low">⚡ Only {totalAvailable} seats left!</span>
        ) : (
          <span style={{ color: '#34d399', fontSize: '0.85rem' }}>
            ✅ {totalAvailable} seats available
          </span>
        )}
      </div>

      <Link to={`/events/${event._id}`}>
        <button className="btn-primary" style={{ marginTop: '0.5rem', width: '100%' }}>
          View Details
        </button>
      </Link>
    </div>
  );
};

export default EventCard;
