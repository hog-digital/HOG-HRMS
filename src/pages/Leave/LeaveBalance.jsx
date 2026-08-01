import React, { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import { leaveService } from '../services/leaveService-REVISED';
import '../styles/LeaveManagement.css';

function LeaveBalance() {
  const { userProfile } = useContext(AuthContext);
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(true);

  const getCurrentMonth = () => {
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];
    return monthNames[new Date().getMonth()];
  };

  useEffect(() => {
    loadBalance();
  }, []);

  const loadBalance = async () => {
    try {
      const balanceData = await leaveService.getLeaveBalance(userProfile.uid);
      setBalance(balanceData);
      setLoading(false);
    } catch (error) {
      console.error('Failed to load balance:', error);
      setLoading(false);
    }
  };

  if (loading) return <div className="leave-loading">Loading...</div>;
  if (!balance) return <div className="leave-error">No leave balance found</div>;

  const currentMonth = getCurrentMonth();
  const monthData = balance.monthly[currentMonth];
  const currentAvailable = (monthData.allocated - monthData.used) + monthData.carryforward;
  const utilizationPercent = Math.round((balance.totalUsed / balance.totalAllocation) * 100);

  return (
    <div className="leave-container">
      <div className="leave-header">
        <h2>📊 Leave Balance</h2>
      </div>

      <div className="leave-cards-grid">
        {/* Current Month */}
        <div className="leave-card card-primary">
          <h3>📅 This Month ({currentMonth})</h3>
          <div className="leave-stat">
            <div className="stat-value">{currentAvailable}</div>
            <div className="stat-label">Available Days</div>
          </div>
          <div className="leave-breakdown">
            <div className="breakdown-item">
              <span>Monthly Allocation:</span>
              <strong>{monthData.allocated}</strong>
            </div>
            <div className="breakdown-item">
              <span>Already Used:</span>
              <strong>{monthData.used}</strong>
            </div>
            <div className="breakdown-item">
              <span>Carryforward:</span>
              <strong>{monthData.carryforward}</strong>
            </div>
          </div>
        </div>

        {/* Yearly Overview */}
        <div className="leave-card card-secondary">
          <h3>📈 Yearly Summary</h3>
          <div className="leave-stat">
            <div className="stat-value">{balance.totalRemaining}</div>
            <div className="stat-label">Remaining Days</div>
          </div>
          <div className="leave-breakdown">
            <div className="breakdown-item">
              <span>Total Allocation:</span>
              <strong>{balance.totalAllocation}</strong>
            </div>
            <div className="breakdown-item">
              <span>Total Used:</span>
              <strong>{balance.totalUsed}</strong>
            </div>
          </div>
        </div>

        {/* Usage Progress */}
        <div className="leave-card card-progress">
          <h3>📊 Utilization</h3>
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{width: `${utilizationPercent}%`}}
            />
          </div>
          <div className="progress-text">
            {utilizationPercent}% ({balance.totalUsed} of {balance.totalAllocation})
          </div>
        </div>
      </div>

      {/* Monthly Breakdown Table */}
      <div className="leave-section">
        <h3>📋 Monthly Details</h3>
        <div className="leave-table-wrapper">
          <table className="leave-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Allocated</th>
                <th>Used</th>
                <th>Carryforward</th>
                <th>Available</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(balance.monthly).map(([month, data]) => (
                <tr key={month} className={month === currentMonth ? 'current-month' : ''}>
                  <td><strong>{month}</strong></td>
                  <td>{data.allocated}</td>
                  <td>{data.used}</td>
                  <td>{data.carryforward}</td>
                  <td className="available-cell">
                    {(data.allocated - data.used) + data.carryforward}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default LeaveBalance;
