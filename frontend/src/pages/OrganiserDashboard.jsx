import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const OrganiserDashboard = () => {
  const { token } = useAuth();

  // Analytics state
  const [analytics, setAnalytics] = useState([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState('');

  // Create event form state
  const [form, setForm] = useState({
    title: '',
    description: '',
    location: '',
    date: '',
  });
  const [categories, setCategories] = useState([
    { categoryName: '', price: '', capacity: '' },
  ]);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createSuccess, setCreateSuccess] = useState('');

  const fetchAnalytics = async () => {
    setAnalyticsLoading(true);
    setAnalyticsError('');
    try {
      const res = await fetch('/api/events/organiser/analytics', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not fetch analytics.');
      setAnalytics(data.analytics);
    } catch (err) {
      setAnalyticsError(err.message);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [token]);

  // Form handlers
  const handleFormChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleCategoryChange = (index, field, value) => {
    setCategories((prev) =>
      prev.map((cat, i) => (i === index ? { ...cat, [field]: value } : cat))
    );
  };

  const addCategory = () => {
    setCategories((prev) => [...prev, { categoryName: '', price: '', capacity: '' }]);
  };

  const removeCategory = (index) => {
    if (categories.length === 1) return; // keep at least one
    setCategories((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setCreateLoading(true);
    setCreateError('');
    setCreateSuccess('');

    // Validate categories
    for (const cat of categories) {
      if (!cat.categoryName || !cat.price || !cat.capacity) {
        setCreateError('Please fill all category fields (name, price, capacity).');
        setCreateLoading(false);
        return;
      }
    }

    const payload = {
      ...form,
      categories: categories.map((cat) => ({
        categoryName: cat.categoryName,
        price: Number(cat.price),
        capacity: Number(cat.capacity),
      })),
    };

    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to create event.');

      setCreateSuccess(`✅ Event "${data.event.title}" created successfully!`);
      setForm({ title: '', description: '', location: '', date: '' });
      setCategories([{ categoryName: '', price: '', capacity: '' }]);
      fetchAnalytics(); // Refresh analytics
    } catch (err) {
      setCreateError(err.message);
    } finally {
      setCreateLoading(false);
    }
  };

  return (
    <div className="dashboard">
      <h1 className="page-title">📊 Organiser Dashboard</h1>
      <p className="page-subtitle">Manage your events and track ticket sales in real time.</p>

      {/* Analytics Section */}
      <h3 style={{ color: '#94a3b8', marginBottom: '0.5rem' }}>📈 Event Analytics</h3>
      {analyticsError && <div className="alert alert-error">{analyticsError}</div>}
      {analyticsLoading ? (
        <p className="loading-text">Loading analytics…</p>
      ) : analytics.length === 0 ? (
        <p className="empty-state">No events yet. Create your first event below.</p>
      ) : (
        <div className="analytics-grid">
          {analytics.map((item) => {
            const eventDate = new Date(item.date).toLocaleDateString('en-IN', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            });
            return (
              <div key={item._id} className="analytics-card">
                <h4>{item.title}</h4>
                <div className="stat-row">
                  <span>📅 Date</span>
                  <span>{eventDate}</span>
                </div>
                <div className="stat-row">
                  <span>📍 Location</span>
                  <span>{item.location}</span>
                </div>
                <div className="stat-row">
                  <span>🪑 Total Seats</span>
                  <span>{item.totalSeats}</span>
                </div>
                <div className="stat-row">
                  <span>🎫 Tickets Sold</span>
                  <span>{item.totalTicketsSold}</span>
                </div>
                <div className="stat-row">
                  <span>💰 Revenue</span>
                  <span>₹{item.totalRevenue}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Event Form */}
      <div className="create-event-form">
        <h3>➕ Create New Event</h3>
        {createSuccess && <div className="alert alert-success">{createSuccess}</div>}
        {createError && <div className="alert alert-error">{createError}</div>}

        <form onSubmit={handleCreateEvent}>
          <input
            type="text"
            name="title"
            placeholder="Event Title *"
            value={form.title}
            onChange={handleFormChange}
            required
          />
          <textarea
            name="description"
            placeholder="Event Description *"
            value={form.description}
            onChange={handleFormChange}
            required
          />
          <input
            type="text"
            name="location"
            placeholder="Location *"
            value={form.location}
            onChange={handleFormChange}
            required
          />
          <input
            type="datetime-local"
            name="date"
            value={form.date}
            onChange={handleFormChange}
            required
          />

          {/* Categories */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ color: '#94a3b8', fontSize: '0.9rem', display: 'block', marginBottom: '0.5rem' }}>
              🎫 Ticket Categories
            </label>
            {categories.map((cat, index) => (
              <div
                key={index}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr auto',
                  gap: '0.5rem',
                  marginBottom: '0.5rem',
                  alignItems: 'center',
                }}
              >
                <input
                  type="text"
                  placeholder="Category Name (e.g. VIP)"
                  value={cat.categoryName}
                  onChange={(e) => handleCategoryChange(index, 'categoryName', e.target.value)}
                  style={{ marginBottom: 0 }}
                  required
                />
                <input
                  type="number"
                  placeholder="Price (₹)"
                  value={cat.price}
                  min="0"
                  onChange={(e) => handleCategoryChange(index, 'price', e.target.value)}
                  style={{ marginBottom: 0 }}
                  required
                />
                <input
                  type="number"
                  placeholder="Capacity"
                  value={cat.capacity}
                  min="1"
                  onChange={(e) => handleCategoryChange(index, 'capacity', e.target.value)}
                  style={{ marginBottom: 0 }}
                  required
                />
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => removeCategory(index)}
                  disabled={categories.length === 1}
                  style={{ padding: '0.5rem 0.75rem' }}
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addCategory}
              className="btn-primary"
              style={{ background: '#334155', marginTop: '0.5rem' }}
            >
              + Add Category
            </button>
          </div>

          <button type="submit" className="btn-primary" disabled={createLoading}>
            {createLoading ? 'Creating Event…' : 'Create Event'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default OrganiserDashboard;
