import { Link } from 'react-router-dom';
import { getEventVisual } from '../utils/eventVisual';

/**
 * EventCard – Displays a summary card for a single event.
 * Props:
 *   event: Event object (with categories array)
 */
const EventCard = ({ event }) => {
  const totalAvailable = event.categories
    ? event.categories.reduce((sum, c) => sum + c.availableSeats, 0)
    : 0;

  const date = new Date(event.date);
  const eventDate = date.toLocaleDateString('en-IN', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const chipMonth = date.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase();
  const chipDay = date.getDate();

  const prices = (event.categories || []).map((c) => c.price);
  const minPrice = prices.length ? Math.min(...prices) : 0;

  const { emoji, gradient } = getEventVisual(event);

  return (
    <div className="event-card">
      <div className="event-card-cover" style={{ background: gradient }}>
        <span className="cover-emoji" aria-hidden="true">{emoji}</span>
        <div className="date-chip">
          <span>{chipMonth}</span>
          <strong>{chipDay}</strong>
        </div>
        {totalAvailable === 0 && <span className="cover-flag cover-flag-sold">Sold out</span>}
        {totalAvailable > 0 && totalAvailable <= 10 && (
          <span className="cover-flag cover-flag-low">Selling fast</span>
        )}
      </div>

      <div className="event-card-body">
        <h3>{event.title}</h3>
        <div className="event-card-meta">
          <span>📅 {eventDate}</span>
          <span>📍 {event.location}</span>
          {event.organiserId?.name && <span>🎤 By {event.organiserId.name}</span>}
        </div>

        <div className="event-card-categories">
          {event.categories?.map((cat) => (
            <span key={cat.categoryName} className="category-badge">
              {cat.categoryName} – ₹{cat.price}
            </span>
          ))}
        </div>

        <div className="event-card-footer">
          <div className="event-card-price">
            <span>From</span> <strong>{minPrice === 0 ? 'Free' : `₹${minPrice}`}</strong>
          </div>
          <div>
            {totalAvailable === 0 ? (
              <span className="seats-none">🚫 Sold Out</span>
            ) : totalAvailable <= 10 ? (
              <span className="seats-low">⚡ Only {totalAvailable} seats left!</span>
            ) : (
              <span className="seats-ok">✅ {totalAvailable} seats available</span>
            )}
          </div>
        </div>

        <Link to={`/events/${event._id}`}>
          <button className="btn-primary" style={{ width: '100%' }}>
            View Details
          </button>
        </Link>
      </div>
    </div>
  );
};

export default EventCard;