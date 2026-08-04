import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/firebaseService';
import '../styles/LoginPage.css';

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await authService.login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
  <div className="login-box">
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '15px', marginBottom: '30px' }}>
      <img 
        <img src="/logo-login.png" 
        alt="HOG Digital Logo" 
        style={{ 
          height: '60px', 
          width: 'auto',
          objectFit: 'contain'
        }}
      />
      <h1 style={{ margin: 0, fontSize: '28px' }}>HOG Digital HRMS</h1>
    </div>
        
        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label>Email:</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@hodigital.com"
              required
            />
          </div>

          <div className="form-group">
            <label>Password:</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          {error && <div className="error-message">❌ {error}</div>}

          <button type="submit" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div className="demo-info">
          <p><strong>Demo Login:</strong></p>
          <p>Email: admin@hodigital.com</p>
          <p>Password: Admin@123</p>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
