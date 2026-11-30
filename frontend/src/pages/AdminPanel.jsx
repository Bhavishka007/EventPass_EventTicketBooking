import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

const AdminPanel = () => {
  const { authFetch, user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    try {
      const [usersRes, statsRes] = await Promise.all([
        authFetch('/api/admin/users'),
        authFetch('/api/admin/stats'),
      ]);
      const usersData = await usersRes.json();
      const statsData = await statsRes.json();
      if (!usersRes.ok) throw new Error(usersData.message || 'Could not load users.');
      if (!statsRes.ok) throw new Error(statsData.message || 'Could not load stats.');
      setUsers(usersData.users);
      setStats(statsData.stats);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    load();
  }, [load]);

  const changeRole = async (id, role) => {
    setMessage('');
    setError('');
    try {
      const res = await authFetch(`/api/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not change role.');
      setMessage(`${data.user.name} is now ${data.user.role}.`);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteUser = async (u) => {
    if (!window.confirm(`Delete user ${u.name} (${u.email})?`)) return;
    setMessage('');
    setError('');
    try {
      const res = await authFetch(`/api/admin/users/${u._id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not delete user.');
      setMessage(`User ${u.name} deleted.`);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <p className="loading-text">Loading admin panel…</p>;

  return (
    <div>
      <h1 className="page-title">🛡️ Admin Panel</h1>
      <p className="page-subtitle">Platform overview and user management.</p>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {stats && (
        <div className="summary-row">
          {stats.usersByRole.map((r) => (
            <div key={r._id} className="summary-card"><span>{r._id}s</span><strong>{r.count}</strong></div>
          ))}
          <div className="summary-card"><span>Events</span><strong>{stats.totalEvents}</strong></div>
          <div className="summary-card"><span>Tickets sold</span><strong>{stats.ticketsSold}</strong></div>
          <div className="summary-card"><span>Revenue</span><strong>₹{stats.revenue}</strong></div>
        </div>
      )}

      <h3 style={{ color: 'var(--muted)', margin: '1.5rem 0 0.5rem' }}>👥 Users</h3>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th></th></tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isMe = u._id === me?._id;
              return (
                <tr key={u._id}>
                  <td>{u.name}{isMe && ' (you)'}</td>
                  <td>{u.email}</td>
                  <td>
                    <select value={u.role} disabled={isMe} onChange={(e) => changeRole(u._id, e.target.value)}>
                      <option value="attendee">attendee</option>
                      <option value="organiser">organiser</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td>{new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
                  <td>
                    <button className="btn-danger btn-small" disabled={isMe} onClick={() => deleteUser(u)}>Delete</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminPanel;
