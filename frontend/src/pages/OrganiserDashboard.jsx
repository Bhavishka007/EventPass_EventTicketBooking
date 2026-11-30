import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const emptyCategory = { categoryName: '', price: '', capacity: '', sold: 0, existing: false };
const emptyForm = { title: '', description: '', location: '' , date: '' };

const pad = (n) => String(n).padStart(2, '0');
// ISO date from the server -> value for <input type="datetime-local">
const toLocalInput = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const OrganiserDashboard = () => {
  const { authFetch } = useAuth();
  const { socket } = useSocket();
  const formRef = useRef(null);

  // Analytics state
  const [analytics, setAnalytics] = useState([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState('');

  // Create / edit event form state (controlled form)
  const [form, setForm] = useState(emptyForm);
  const [categories, setCategories] = useState([{ ...emptyCategory }]);
  const [editingId, setEditingId] = useState(null); // null = creating, otherwise the event being edited
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const fetchAnalytics = useCallback(async () => {
    try {
      const res = await authFetch('/api/events/organiser/analytics');
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not fetch analytics.');
      setAnalytics(data.analytics);
      setAnalyticsError('');
    } catch (err) {
      setAnalyticsError(err.message);
    } finally {
      setAnalyticsLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  // Live: whenever any ticket is booked/cancelled, refresh the numbers (debounced)
  useEffect(() => {
    if (!socket) return;
    let timer;
    const join = () => socket.emit('joinList');
    if (socket.connected) join();
    socket.on('connect', join);

    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(fetchAnalytics, 400);
    };
    socket.on('seatUpdated', refresh);
    socket.on('eventDeleted', refresh);

    return () => {
      clearTimeout(timer);
      socket.emit('leaveList');
      socket.off('connect', join);
      socket.off('seatUpdated', refresh);
      socket.off('eventDeleted', refresh);
    };
  }, [socket, fetchAnalytics]);

  // ---------- form handlers ----------
  const handleFormChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleCategoryChange = (index, field, value) => {
    setCategories((prev) => prev.map((cat, i) => (i === index ? { ...cat, [field]: value } : cat)));
  };

  const addCategory = () => setCategories((prev) => [...prev, { ...emptyCategory }]);

  const removeCategory = (index) => {
    if (categories.length === 1) return; // keep at least one
    setCategories((prev) => prev.filter((_, i) => i !== index));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setCategories([{ ...emptyCategory }]);
    setEditingId(null);
  };

  const startEdit = async (eventId) => {
    setFormError('');
    setFormSuccess('');
    try {
      const res = await fetch(`/api/events/${eventId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not load event.');
      const ev = data.event;
      setForm({
        title: ev.title,
        description: ev.description,
        location: ev.location,
        date: toLocalInput(ev.date),
      });
      setCategories(
        ev.categories.map((c) => ({
          categoryName: c.categoryName,
          price: String(c.price),
          capacity: String(c.capacity),
          sold: c.capacity - c.availableSeats, // tickets already sold in this category
          existing: true,
        }))
      );
      setEditingId(eventId);
      formRef.current?.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleDelete = async (item) => {
    if (
      !window.confirm(
        `Delete "${item.title}"?\n\nAll confirmed bookings for this event will be cancelled. This cannot be undone.`
      )
    )
      return;
    setFormError('');
    setFormSuccess('');
    try {
      const res = await authFetch(`/api/events/${item._id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not delete event.');
      setFormSuccess(`Event "${item.title}" deleted (${data.cancelledBookings} booking(s) cancelled).`);
      if (editingId === item._id) resetForm();
      fetchAnalytics();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    setFormSuccess('');

    for (const cat of categories) {
      if (!cat.categoryName.trim() || cat.price === '' || !cat.capacity) {
        setFormError('Please fill all category fields (name, price, capacity).');
        setSaving(false);
        return;
      }
    }

    const payload = {
      ...form,
      date: new Date(form.date).toISOString(), // datetime-local is in local time -> send an absolute time
      categories: categories.map((cat) => ({
        categoryName: cat.categoryName.trim(),
        price: Number(cat.price),
        capacity: Number(cat.capacity),
      })),
    };

    try {
      const res = await authFetch(editingId ? `/api/events/${editingId}` : '/api/events', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to save event.');

      setFormSuccess(`✅ Event "${data.event.title}" ${editingId ? 'updated' : 'created'} successfully!`);
      resetForm();
      fetchAnalytics();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Totals for the summary cards
  const totals = analytics.reduce(
    (acc, a) => ({
      sold: acc.sold + a.totalTicketsSold,
      revenue: acc.revenue + a.totalRevenue,
    }),
    { sold: 0, revenue: 0 }
  );

  return (
    <div className="dashboard">
      <h1 className="page-title">📊 Organiser Dashboard</h1>
      <p className="page-subtitle">Manage your events and track ticket sales in real time.</p>

      {/* Analytics Section */}
      <h3 style={{ color: '#94a3b8', marginBottom: '0.5rem' }}>📈 Event Analytics</h3>
      {analyticsError && <div className="alert alert-error">{analyticsError}</div>}
      {formSuccess && !formError && <div className="alert alert-success">{formSuccess}</div>}

      {analyticsLoading ? (
        <p className="loading-text">Loading analytics…</p>
      ) : analytics.length === 0 ? (
        <p className="empty-state">No events yet. Create your first event below.</p>
      ) : (
        <>
          <div className="summary-row">
            <div className="summary-card"><span>Events</span><strong>{analytics.length}</strong></div>
            <div className="summary-card"><span>Tickets sold</span><strong>{totals.sold}</strong></div>
            <div className="summary-card"><span>Revenue</span><strong>₹{totals.revenue}</strong></div>
          </div>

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
                  <div className="stat-row"><span>📅 Date</span><span>{eventDate}</span></div>
                  <div className="stat-row"><span>📍 Location</span><span>{item.location}</span></div>
                  <div className="stat-row"><span>🪑 Total Seats</span><span>{item.totalSeats}</span></div>
                  <div className="stat-row"><span>🎫 Tickets Sold</span><span>{item.totalTicketsSold}</span></div>
                  <div className="stat-row"><span>💰 Revenue</span><span>₹{item.totalRevenue}</span></div>
                  <div className="card-actions">
                    <button className="btn-primary btn-small" onClick={() => startEdit(item._id)}>Edit</button>
                    <button className="btn-danger btn-small" onClick={() => handleDelete(item)}>Delete</button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Create / Edit Event Form */}
      <div className="create-event-form" ref={formRef}>
        <h3>{editingId ? '✏️ Edit Event' : '➕ Create New Event'}</h3>
        {formError && <div className="alert alert-error">{formError}</div>}

        <form onSubmit={handleSubmit}>
          <input type="text" name="title" placeholder="Event Title *" value={form.title} onChange={handleFormChange} required />
          <textarea name="description" placeholder="Event Description *" value={form.description} onChange={handleFormChange} required />
          <input type="text" name="location" placeholder="Location *" value={form.location} onChange={handleFormChange} required />
          <input
            type="datetime-local"
            name="date"
            value={form.date}
            min={editingId ? undefined : toLocalInput(new Date())}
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
                  readOnly={cat.existing}
                  title={cat.existing ? 'Existing category names cannot be changed' : ''}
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
                  placeholder={cat.sold ? `Capacity (${cat.sold} sold)` : 'Capacity'}
                  value={cat.capacity}
                  min={Math.max(1, cat.sold || 1)}
                  step="1"
                  onChange={(e) => handleCategoryChange(index, 'capacity', e.target.value)}
                  style={{ marginBottom: 0 }}
                  required
                />
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => removeCategory(index)}
                  disabled={categories.length === 1 || cat.sold > 0}
                  title={cat.sold > 0 ? 'Tickets already sold in this category' : 'Remove category'}
                  style={{ padding: '0.5rem 0.75rem' }}
                >
                  ✕
                </button>
              </div>
            ))}
            <button type="button" onClick={addCategory} className="btn-primary" style={{ background: '#334155', marginTop: '0.5rem' }}>
              + Add Category
            </button>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Create Event'}
            </button>
            {editingId && (
              <button type="button" className="btn-primary" style={{ background: '#475569' }} onClick={resetForm}>
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default OrganiserDashboard;
