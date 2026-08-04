import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { authService } from '../services/firebaseService';
import '../styles/LoginPage.css';

function LoginPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useContext(AuthContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    navigate('/dashboard');
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await authService.login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '15px', marginBottom: '30px' }}>
          <img src="/logo-login.png" alt="HOG Digital Logo" style={{ height: '60px', width: 'auto', objectFit: 'contain' }} />
          <h1 style={{ margin: 0, fontSize: '28px', color: '#333' }}>HOG Digital HRMS</h1>
        </div>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input type="email" id="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" required />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input type="password" id="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required />
          </div>

          <button type="submit" disabled={loading} className="login-btn">
            {loading ? '🔄 Logging in...' : '🔐 Login'}
          </button>
        </form>

        <div className="demo-info">
          <p><strong>Demo Admin:</strong></p>
          <p>Email: admin@hodigital.com</p>
          <p>Password: Admin@123</p>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;