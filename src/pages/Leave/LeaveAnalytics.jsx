import React, { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import { leaveService } from '../services/leaveService-REVISED';
import '../styles/LeaveManagement.css';

function LeaveAnalytics() {
  const { userProfile } = useContext(AuthContext);
  const [balance, setBalance] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      const [balanceData, appsData] = await Promise.all([
        leaveService.getLeaveBalance(userProfile.uid),
        leaveService.getLeaveApplications(userProfile.uid)
      ]);
      
      setBalance(balanceData);
      setApplications(appsData);
      setLoading(false);
    } catch (error) {
      console.error('Failed to load analytics:', error);
      setLoading(false);
    }
  };

  if (loading) return <div className="leave-loading">Loading analytics...</div>;
  if (!balance) return <div className="leave-error">No data available</div>;

  const approved = applications.filter(app => app.status === 'approved');
  const rejected = applications.filter(app => app.status === 'rejected');
  const pending = applications.filter(app => app.status === 'pending');

  const monthlyStats = {};
  Object.entries(balance.monthly).forEach(([month, data]) => {
    monthlyStats[month] = {
      month,
      allocated: data.allocated,
      used: data.used,
      carryforward: data.carryforward,
      available: (data.allocated - data.used) + data.carryforward
    };
  });

  return (
    <div className="leave-container">
      <div className="leave-header">
        <h2>📊 Leave Analytics & Reports</h2>
      </div>

      <div className="analytics-grid">
        <div className="analytics-card">
          <h3>📅 Applications</h3>
          <div className="stat-item">
            <span>Total Applied</span>
            <strong className="stat-number">{applications.length}</strong>
          </div>
          <div className="stat-item">
            <span>Approved</span>
            <strong className="stat-number approved">{approved.length}</strong>
          </div>
          <div className="stat-item">
            <span>Rejected</span>
            <strong className="stat-number rejected">{rejected.length}</strong>
          </div>
          <div className="stat-item">
            <span>Pending</span>
            <strong className="stat-number pending">{pending.length}</strong>
          </div>
        </div>

        <div className="analytics-card">
          <h3>📈 Leave Usage</h3>
          <div className="stat-item">
            <span>Total Allocated</span>
            <strong className="stat-number">{balance.totalAllocation}</strong>
          </div>
          <div className="stat-item">
            <span>Total Used</span>
            <strong className="stat-number used">{balance.totalUsed}</strong>
          </div>
          <div className="stat-item">
            <span>Remaining</span>
            <strong className="stat-number remaining">{balance.totalRemaining}</strong>
          </div>
          <div className="stat-item">
            <span>Utilization</span>
            <strong className="stat-number">
              {Math.round((balance.totalUsed / balance.totalAllocation) * 100)}%
            </strong>
          </div>
        </div>

        <div className="analytics-card">
          <h3>📋 Status Breakdown</h3>
          <div className="status-chart">
            <div className="chart-bar approved">
              <div className="bar-fill" style={{width: `${(approved.length/applications.length)*100}%`}}></div>
              <span>Approved: {approved.length}</span>
            </div>
            <div className="chart-bar rejected">
              <div className="bar-fill" style={{width: `${(rejected.length/applications.length)*100}%`}}></div>
              <span>Rejected: {rejected.length}</span>
            </div>
            <div className="chart-bar pending">
              <div className="bar-fill" style={{width: `${(pending.length/applications.length)*100}%`}}></div>
              <span>Pending: {pending.length}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="analytics-section">
        <h3>📊 Monthly Breakdown</h3>
        <div className="leave-table-wrapper">
          <table className="analytics-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Allocated</th>
                <th>Used</th>
                <th>Carryforward</th>
                <th>Available</th>
                <th>Usage %</th>
              </tr>
            </thead>
            <tbody>
              {Object.values(monthlyStats).map((stat) => (
                <tr key={stat.month}>
                  <td><strong>{stat.month}</strong></td>
                  <td>{stat.allocated}</td>
                  <td>{stat.used}</td>
                  <td>{stat.carryforward}</td>
                  <td>{stat.available}</td>
                  <td>
                    <div className="mini-progress">
                      <div 
                        className="mini-bar"
                        style={{width: `${(stat.used/stat.allocated)*100}%`}}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="analytics-section">
        <h3>📝 Recent Applications</h3>
        <div className="recent-applications">
          {applications.slice(0, 5).map(app => (
            <div key={app.id} className="recent-app-item">
              <div>
                <span className="app-date">{app.startDate} to {app.endDate}</span>
                <span className={`app-status status-${app.status}`}>{app.status}</span>
              </div>
              <div className="app-duration">
                <strong>{app.duration} day(s)</strong>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default LeaveAnalytics;
