import React, { useState, useEffect } from 'react';
import { leaveService } from '../services/leaveService-REVISED';
import '../styles/LeaveManagement.css';

function BalanceManagement() {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState('April');
  const [adjustment, setAdjustment] = useState(0);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const months = ['April', 'May', 'June', 'July', 'August', 'September',
    'October', 'November', 'December', 'January', 'February', 'March'];

  useEffect(() => {
    // This would require fetching all users from Firestore
    // For now, showing structure
    setLoading(false);
  }, []);

  const handleAdjustBalance = async () => {
    if (!selectedEmployee || !reason) {
      setMessage('❌ Please select employee and enter reason');
      return;
    }

    try {
      await leaveService.adminAdjustLeaveBalance(
        selectedEmployee,
        selectedMonth,
        adjustment,
        reason
      );
      
      setMessage('✅ Balance adjusted successfully');
      setAdjustment(0);
      setReason('');
      setSelectedEmployee(null);
    } catch (error) {
      setMessage('❌ ' + error.message);
    }
  };

  return (
    <div className="leave-container">
      <div className="leave-header">
        <h2>⚙️ Leave Balance Management</h2>
        <p>Admin: Adjust employee leave balances</p>
      </div>

      {message && (
        <div className={`leave-message leave-message-${message.includes('✅') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      <div className="balance-management-form">
        <div className="form-group">
          <label>Select Employee *</label>
          <input
            type="text"
            placeholder="Search employee by name or ID"
            onChange={(e) => setSelectedEmployee(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Select Month *</label>
          <select 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          >
            {months.map(month => (
              <option key={month} value={month}>{month}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Adjustment (Add/Remove leaves) *</label>
          <div className="adjustment-input">
            <button onClick={() => setAdjustment(adjustment - 1)} className="btn-decrement">−</button>
            <input 
              type="number" 
              value={adjustment}
              onChange={(e) => setAdjustment(parseInt(e.target.value) || 0)}
              className="adjustment-value"
            />
            <button onClick={() => setAdjustment(adjustment + 1)} className="btn-increment">+</button>
          </div>
          <small>Positive: Add leaves | Negative: Remove leaves</small>
        </div>

        <div className="form-group">
          <label>Reason for Adjustment *</label>
          <textarea
            rows="3"
            placeholder="Explain why this adjustment is being made"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>

        <button 
          className="btn btn-apply" 
          onClick={handleAdjustBalance}
          disabled={!selectedEmployee || !reason}
        >
          ✅ Apply Adjustment
        </button>
      </div>

      <div className="balance-info-card">
        <h3>📋 Adjustment Guidelines</h3>
        <ul>
          <li>✅ Add leaves for: Additional vacation, adjustment credits, corrections</li>
          <li>❌ Remove leaves for: Advance leave taken, corrections, policy changes</li>
          <li>📝 Always maintain audit trail with proper reason</li>
          <li>🔍 All adjustments are logged and traceable</li>
        </ul>
      </div>
    </div>
  );
}

export default BalanceManagement;
