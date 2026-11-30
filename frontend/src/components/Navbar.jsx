import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">🎟 EventPass</Link>
      <ul className="navbar-links">
        <li><Link to="/">Events</Link></li>
        {isAuthenticated ? (
          <>
            {user?.role === 'attendee' && <li><Link to="/bookings">My Bookings</Link></li>}
            {(user?.role === 'organiser' || user?.role === 'admin') && (
              <li><Link to="/dashboard">Dashboard</Link></li>
            )}
            {user?.role === 'admin' && <li><Link to="/admin">Admin</Link></li>}
            <li>
              <span style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
                👤 {user?.name} ({user?.role})
              </span>
            </li>
            <li>
              <button className="btn-logout" onClick={handleLogout}>
                Logout
              </button>
            </li>
          </>
        ) : (
          <>
            <li><Link to="/login">Login</Link></li>
            <li><Link to="/register">Register</Link></li>
          </>
        )}
      </ul>
    </nav>
  );
};

export default Navbar;
