import React, { useState, useEffect } from 'react';
import { leaveService } from '../services/leaveService-REVISED';
import '../styles/LeaveManagement.css';

function AdminLeaveApproval() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [selectedAppId, setSelectedAppId] = useState(null);
  const [comments, setComments] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadApplications();
  }, [filter]);

  const loadApplications = async () => {
    try {
      let apps = [];
      if (filter === 'pending') {
        apps = await leaveService.getPendingLeaveApplications();
      } else {
        apps = await leaveService.getAllLeaveApplications();
        if (filter !== 'all') {
          apps = apps.filter(app => app.status === filter);
        }
      }
      setApplications(apps);
      setLoading(false);
    } catch (error) {
      console.error('Failed to load applications:', error);
      setLoading(false);
    }
  };

  const handleApprove = async (appId) => {
    try {
      await leaveService.approveLeave(appId, comments);
      setMessage('✅ Leave approved successfully');
      setComments('');
      setSelectedAppId(null);
      setTimeout(() => loadApplications(), 500);
    } catch (error) {
      setMessage('❌ Failed to approve: ' + error.message);
    }
  };

  const handleReject = async (appId) => {
    try {
      await leaveService.rejectLeave(appId, comments);
      setMessage('✅ Leave rejected');
      setComments('');
      setSelectedAppId(null);
      setTimeout(() => loadApplications(), 500);
    } catch (error) {
      setMessage('❌ Failed to reject: ' + error.message);
    }
  };

  if (loading) return <div className="leave-loading">⏳ Loading applications...</div>;

  return (
    <div className="leave-container">
      <div className="leave-header">
        <h2>✅ Leave Approvals</h2>
        <p>Review and approve employee leave applications</p>
      </div>

      {message && (
        <div className={`leave-message leave-message-${message.includes('✅') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      <div className="leave-filters">
        {['pending', 'approved', 'rejected', 'all'].map(f => (
          <button
            key={f}
            className={`filter-btn ${filter === f ? 'active' : ''}`}
            onClick={() => {
              setFilter(f);
              setMessage('');
            }}
          >
            {f === 'all' ? '📋 All' : 
             f === 'pending' ? '⏳ Pending' :
             f === 'approved' ? '✅ Approved' : '❌ Rejected'}
          </button>
        ))}
      </div>

      <div className="leave-applications-list">
        {applications.length === 0 ? (
          <p className="no-data">✨ No {filter} leave applications found</p>
        ) : (
          applications.map(app => (
            <div key={app.id} className="application-card">
              <div className="app-header">
                <div>
                  <h4>{app.employeeName}</h4>
                  <p>📅 {app.startDate} to {app.endDate} • {app.duration} day(s)</p>
                </div>
                <span className={`status-badge status-${app.status}`}>
                  {app.status === 'pending' ? '⏳' : 
                   app.status === 'approved' ? '✅' : '❌'} 
                  {app.status.toUpperCase()}
                </span>
              </div>
              
              <div className="app-body">
                <p><strong>📝 Reason:</strong> {app.reason}</p>
                {app.substituteEmployee && (
                  <p><strong>👤 Substitute:</strong> {app.substituteEmployee}</p>
                )}
                {app.comments && <p><strong>💬 Comments:</strong> {app.comments}</p>}
              </div>

              {app.status === 'pending' && (
                <div className="app-actions">
                  <textarea
                    placeholder="Add approval/rejection comments (optional)"
                    value={selectedAppId === app.id ? comments : ''}
                    onChange={(e) => {
                      if (selectedAppId === app.id) {
                        setComments(e.target.value);
                      } else {
                        setSelectedAppId(app.id);
                        setComments(e.target.value);
                      }
                    }}
                    rows="2"
                  />
                  <div className="action-buttons">
                    <button 
                      className="btn btn-approve" 
                      onClick={() => handleApprove(app.id)}
                    >
                      ✅ Approve
                    </button>
                    <button 
                      className="btn btn-reject" 
                      onClick={() => handleReject(app.id)}
                    >
                      ❌ Reject
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default AdminLeaveApproval;
