import React, { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import { leaveService } from '../services/leaveService-REVISED';
import '../styles/LeaveManagement.css';

function MonthEndSalaryAdjustment() {
  const { userProfile } = useContext(AuthContext);
  const [balance, setBalance] = useState(null);
  const [salary, setSalary] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [adjustment, setAdjustment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const getCurrentMonth = () => {
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];
    return monthNames[new Date().getMonth()];
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const balanceData = await leaveService.getLeaveBalance(userProfile.uid);
      setBalance(balanceData);
      setLoading(false);
    } catch (error) {
      console.error('Failed to load:', error);
      setLoading(false);
    }
  };

  const handleCalculate = async (option) => {
    if (!salary || salary <= 0) {
      setMessage('❌ Please enter valid salary amount');
      return;
    }

    try {
      const currentMonth = getCurrentMonth();
      const adj = await leaveService.calculateMonthEndLeaveAdjustment(
        userProfile.uid, 
        currentMonth, 
        salary, 
        option
      );
      
      setSelectedOption(option);
      setAdjustment(adj);
      setMessage('');
    } catch (error) {
      setMessage('❌ Failed to calculate: ' + error.message);
    }
  };

  const handleApply = async () => {
    try {
      if (!adjustment) return;
      
      const currentMonth = getCurrentMonth();
      await leaveService.applyMonthEndAdjustment(userProfile.uid, currentMonth, adjustment);
      setMessage('✅ Adjustment applied successfully');
      setAdjustment(null);
      setSelectedOption(null);
      setSalary(0);
      setTimeout(() => loadData(), 500);
    } catch (error) {
      setMessage('❌ Failed to apply: ' + error.message);
    }
  };

  if (loading) return <div className="leave-loading">⏳ Loading...</div>;
  if (!balance) return <div className="leave-error">❌ No leave balance found</div>;

  const currentMonth = getCurrentMonth();
  const monthData = balance.monthly[currentMonth];
  const remainingLeaves = (monthData.allocated - monthData.used) + monthData.carryforward;

  return (
    <div className="leave-container">
      <div className="leave-header">
        <h2>💰 Month-End Salary Adjustment</h2>
        <p>Manage remaining leaves and adjust your salary for {currentMonth}</p>
      </div>

      {message && (
        <div className={`leave-message leave-message-${message.includes('✅') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      <div className="salary-info-card">
        <h3>📊 {currentMonth} - Leave Balance</h3>
        <div className="info-grid">
          <div className="info-item">
            <span>Remaining Leaves:</span>
            <strong className="stat-number">{remainingLeaves} days</strong>
          </div>
          <div className="info-item">
            <span>Monthly Allocation:</span>
            <strong>{monthData.allocated}</strong>
          </div>
          <div className="info-item">
            <span>Already Used:</span>
            <strong>{monthData.used}</strong>
          </div>
          <div className="info-item">
            <span>Carryforward:</span>
            <strong>{monthData.carryforward}</strong>
          </div>
        </div>

        <div style={{marginTop: '15px', paddingTop: '15px', borderTop: '1px solid rgba(0,0,0,0.1)'}}>
          <label>Your Monthly Salary:</label>
          <input 
            type="number" 
            value={salary} 
            onChange={(e) => setSalary(parseFloat(e.target.value))}
            placeholder="Enter your monthly salary"
            style={{width: '100%', marginTop: '8px'}}
          />
        </div>
      </div>

      <div className="salary-options">
        <div className="option-card">
          <h4>✅ Use Remaining Leaves</h4>
          <p>Mark remaining leaves as used. No salary deduction.</p>
          <small>Remaining leaves will be marked as "used" and won't carry forward to next month.</small>
          <button 
            className="btn btn-primary"
            onClick={() => handleCalculate('use_leaves')}
            style={{marginTop: '10px'}}
          >
            💡 Calculate This Option
          </button>
        </div>

        <div className="option-card">
          <h4>💸 Unpaid Leave</h4>
          <p>Remaining leaves are treated as unpaid absence.</p>
          <small>Your salary will be reduced by the daily rate × remaining leaves.</small>
          <button 
            className="btn btn-secondary"
            onClick={() => handleCalculate('unpaid_leave')}
            style={{marginTop: '10px'}}
          >
            💡 Calculate This Option
          </button>
        </div>

        <div className="option-card">
          <h4>⏸️ Keep for Next Month</h4>
          <p>Remaining leaves carry forward to next month.</p>
          <small>Salary stays the same. Leaves available for use in {leaveService.getNextMonth(currentMonth)}.</small>
          <button 
            className="btn btn-tertiary"
            onClick={() => handleCalculate('no_adjustment')}
            style={{marginTop: '10px'}}
          >
            💡 Calculate This Option
          </button>
        </div>
      </div>

      {adjustment && (
        <div className="adjustment-summary">
          <h3>📊 Calculation Summary</h3>
          <p style={{color: '#666', marginBottom: '15px'}}>
            <strong>Selected Option:</strong> {
              selectedOption === 'use_leaves' ? 'Use Remaining Leaves' :
              selectedOption === 'unpaid_leave' ? 'Unpaid Leave' :
              'Keep for Next Month'
            }
          </p>

          <div className="summary-grid">
            <div className="summary-item">
              <span>Remaining Leaves:</span>
              <strong>{adjustment.remainingLeaves} days</strong>
            </div>
            <div className="summary-item">
              <span>Base Monthly Salary:</span>
              <strong>₹{adjustment.originalSalary.toLocaleString('en-IN', {maximumFractionDigits: 2})}</strong>
            </div>
            <div className="summary-item">
              <span>Salary Adjustment:</span>
              <strong className={adjustment.adjustmentAmount !== 0 ? (adjustment.adjustmentAmount < 0 ? 'negative' : 'positive') : ''}>
                {adjustment.adjustmentAmount === 0 ? '₹0 (No change)' : (adjustment.adjustmentAmount < 0 ? '-' : '+') + '₹' + Math.abs(adjustment.adjustmentAmount).toLocaleString('en-IN', {maximumFractionDigits: 2})}
              </strong>
            </div>
            <div className="summary-item final">
              <span>Final Monthly Salary:</span>
              <strong>₹{adjustment.finalSalary.toLocaleString('en-IN', {maximumFractionDigits: 2})}</strong>
            </div>
          </div>

          <button 
            className="btn btn-apply" 
            onClick={handleApply}
            style={{marginTop: '20px'}}
          >
            ✅ Confirm & Apply Adjustment
          </button>
        </div>
      )}
    </div>
  );
}

export default MonthEndSalaryAdjustment;
