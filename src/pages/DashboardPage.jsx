import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { authService } from '../services/firebaseService';
import '../styles/DashboardPage.css';

function DashboardPage() {
  const { userProfile } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await authService.logout();
    navigate('/login');
  };

  return (
    <div className="dashboard-container">
      <nav className="navbar">
  <div className="nav-left">
    <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
      <img 
        src="/logo.png" 
        alt="HOG Digital Logo" 
        style={{ 
          height: '50px', 
          width: 'auto',
          objectFit: 'contain'
        }}
      />
      <h2 style={{ margin: 0, fontSize: '24px' }}>HOG Digital HRMS</h2>
    </div>
  </div>
        <div className="nav-right">
          <span>👤 Welcome, <strong>{userProfile?.name || 'User'}</strong>!</span>
          <button onClick={handleLogout} className="logout-btn">Logout</button>
        </div>
      </nav>

      <div className="dashboard-content">
        <h1>Dashboard</h1>
        <p>Welcome to HOG Digital HRMS!</p>

        <div className="dashboard-grid">
          <div 
            className="card" 
            onClick={() => navigate('/attendance')} 
            style={{ cursor: 'pointer' }}
          >
            <h3>🕐 Check In / Check Out</h3>
            <p>Track your daily attendance</p>
          </div>

          <div className="card">
            <h3>📊 Reports</h3>
            <p>Coming soon...</p>
          </div>

          <div className="card">
            <h3>📅 Leave Management</h3>
            <p>Coming in next update...</p>
          </div>

          <div className="card">
            <h3>⚙️ Settings</h3>
            <p>Coming soon...</p>
          </div>

          {/* Admin Panel - Only show to admin */}
          {userProfile?.role === 'admin' && (
            <div 
              className="card admin-card"
              onClick={() => navigate('/admin')} 
              style={{ cursor: 'pointer' }}
            >
              <h3>⚙️ Admin Panel</h3>
              <p>Manage employees and system</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;