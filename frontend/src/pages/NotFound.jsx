import { Link } from 'react-router-dom';

const NotFound = () => (
  <div style={{ textAlign: 'center', padding: '3rem' }}>
    <h1 className="page-title">404</h1>
    <p className="page-subtitle">This page does not exist.</p>
    <Link to="/">
      <button className="btn-primary">Back to events</button>
    </Link>
  </div>
);

export default NotFound;
