import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import AttendancePage from './pages/AttendancePage';
import AdminPanel from './pages/AdminPanel';
// import LeaveIndex from './pages/leave/LeaveIndex';  // DISABLED TEMPORARILY

function App() {
  const { isAuthenticated, loading } = useContext(AuthContext);

  if (loading) {
    return <div style={{ textAlign: 'center', marginTop: '50px', fontSize: '20px' }}>Loading...</div>;
  }

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        
        <Route 
          path="/dashboard" 
          element={isAuthenticated ? <DashboardPage /> : <Navigate to="/login" />} 
        />
        
        <Route 
          path="/admin" 
          element={isAuthenticated ? <AdminPanel /> : <Navigate to="/login" />} 
        />
        
        <Route 
          path="/attendance" 
          element={isAuthenticated ? <AttendancePage /> : <Navigate to="/login" />} 
        />
        
        {/* LEAVE DISABLED TEMPORARILY
        <Route 
          path="/leaves" 
          element={isAuthenticated ? <LeaveIndex /> : <Navigate to="/login" />} 
        />
        */}
        
        <Route path="/" element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} />} />
      </Routes>
    </Router>
  );
}

export default App;