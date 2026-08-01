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
          <h2>🏢 HOG Digital HRMS</h2>
        </div>
        <div className="nav-right">
          <span>👤 Welcome, <strong>{userProfile?.name}</strong>!</span>
          <button onClick={handleLogout}>Logout</button>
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
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;