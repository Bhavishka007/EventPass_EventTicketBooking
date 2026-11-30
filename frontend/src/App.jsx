import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import EventDetails from './pages/EventDetails';
import BookingHistory from './pages/BookingHistory';
import OrganiserDashboard from './pages/OrganiserDashboard';
import AdminPanel from './pages/AdminPanel';
import NotFound from './pages/NotFound';
import './App.css';

function App() {
  return (
    <div className="app-wrapper">
      <Navbar />
      <main className="main-content">
        <Routes>
          {/* Public pages */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/events/:id" element={<EventDetails />} />

          {/* Protected: attendees only */}
          <Route
            path="/bookings"
            element={
              <ProtectedRoute allowedRoles={['attendee']}>
                <BookingHistory />
              </ProtectedRoute>
            }
          />

          {/* Protected + role-based: organiser / admin */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['organiser', 'admin']}>
                <OrganiserDashboard />
              </ProtectedRoute>
            }
          />

          {/* Protected + role-based: admin only */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminPanel />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
