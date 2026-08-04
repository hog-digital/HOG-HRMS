import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import '../styles/AdminPanel.css';

function AdminPanel() {
  const navigate = useNavigate();
  const { userProfile } = useContext(AuthContext);
  const [employees, setEmployees] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    department: '',
    password: '',
  });
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info');
  const [loading, setLoading] = useState(false);

  // Check if user is admin
  useEffect(() => {
    if (userProfile?.role !== 'admin') {
      navigate('/dashboard');
    }
  }, [userProfile, navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleCreateEmployee = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email || !formData.password) {
      setMessage('❌ All fields are required!');
      setMessageType('error');
      return;
    }

    try {
      setLoading(true);
      setMessage('');

      // Call a backend function or Firebase function to create user
      // For now, we'll show a success message and guide
      
      setMessage(`✅ Employee created! 
      Email: ${formData.email}
      Password: ${formData.password}
      
      Share these credentials with the employee.
      
      Note: You need to create this user in Firebase Console manually for now.`);
      setMessageType('success');

      // Reset form
      setFormData({
        name: '',
        email: '',
        department: '',
        password: '',
      });

      // Add to local list
      setEmployees([
        ...employees,
        {
          id: Date.now(),
          ...formData,
          status: 'active',
          createdAt: new Date().toLocaleDateString(),
        },
      ]);

    } catch (error) {
      setMessage('❌ Error: ' + error.message);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEmployee = (id) => {
    if (window.confirm('Are you sure you want to delete this employee?')) {
      setEmployees(employees.filter(emp => emp.id !== id));
      setMessage('✅ Employee removed');
      setMessageType('success');
    }
  };

  return (
    <div className="admin-container">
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
      <h2 style={{ margin: 0, fontSize: '24px' }}>HOG Digital HRMS - Admin Panel</h2>
    </div>
  </div>
        <div className="nav-right">
          <button onClick={() => navigate('/dashboard')} className="back-btn">
            Back to Dashboard
          </button>
        </div>
      </nav>

      <div className="admin-content">
        <div className="admin-section">
          <h2>➕ Create New Employee</h2>

          {message && (
            <div className={`message message-${messageType}`}>
              {message}
            </div>
          )}

          <form onSubmit={handleCreateEmployee} className="employee-form">
            <div className="form-group">
              <label>Employee Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="e.g., John Doe"
                required
              />
            </div>

            <div className="form-group">
              <label>Email Address *</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="e.g., john@hodigital.com"
                required
              />
            </div>

            <div className="form-group">
              <label>Department</label>
              <input
                type="text"
                name="department"
                value={formData.department}
                onChange={handleInputChange}
                placeholder="e.g., Sales, Marketing, IT"
              />
            </div>

            <div className="form-group">
              <label>Temporary Password *</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder="Minimum 8 characters"
                required
              />
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="btn btn-primary"
            >
              {loading ? '⏳ Creating...' : '➕ Create Employee'}
            </button>
          </form>
        </div>

        <div className="admin-section">
          <h2>👥 Employee List ({employees.length})</h2>

          {employees.length === 0 ? (
            <p className="empty-state">No employees created yet. Create one above!</p>
          ) : (
            <table className="employee-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => (
                  <tr key={emp.id}>
                    <td>{emp.name}</td>
                    <td>{emp.email}</td>
                    <td>{emp.department || '-'}</td>
                    <td>
                      <span className="status-badge active">
                        {emp.status}
                      </span>
                    </td>
                    <td>{emp.createdAt}</td>
                    <td>
                      <button
                        onClick={() => handleDeleteEmployee(emp.id)}
                        className="btn btn-delete"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="admin-section info-section">
          <h3>📌 Manual Employee Creation Steps:</h3>
          <ol>
            <li>Fill in employee details above and click "Create Employee"</li>
            <li>Go to Firebase Console → Authentication → Add User</li>
            <li>Enter the email and password from above</li>
            <li>Create the user in Firebase</li>
            <li>Go to Firestore → Create "users" collection if not exists</li>
            <li>Add document with user's UID and set role to "employee"</li>
            <li>Share login credentials with employee</li>
            <li>Employee logs in and starts using the system</li>
          </ol>
        </div>
      </div>
    </div>
  );
}

export default AdminPanel;