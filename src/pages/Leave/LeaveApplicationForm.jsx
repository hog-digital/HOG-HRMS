import React, { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import { leaveService } from '../services/leaveService-REVISED';
import '../styles/LeaveManagement.css';

function LeaveApplicationForm() {
  const { userProfile } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [availableLeaves, setAvailableLeaves] = useState(0);
  
  const [formData, setFormData] = useState({
    startDate: '',
    endDate: '',
    halfDay: false,
    halfDayType: 'morning',
    reason: '',
    substituteEmployee: ''
  });

  // Get current month
  const getCurrentMonth = () => {
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];
    return monthNames[new Date().getMonth()];
  };

  // Load available leaves on mount
  useEffect(() => {
    loadAvailableLeaves();
  }, []);

  const loadAvailableLeaves = async () => {
    try {
      const month = getCurrentMonth();
      const available = await leaveService.getAvailableLeavesForMonth(userProfile.uid, month);
      setAvailableLeaves(available);
    } catch (error) {
      setMessage('❌ Failed to load leave balance');
      setMessageType('error');
    }
  };

  // Calculate duration
  const calculateDuration = () => {
    if (!formData.startDate || !formData.endDate) return 0;
    const start = new Date(formData.startDate);
    const end = new Date(formData.endDate);
    let days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
    if (formData.halfDay) days = 0.5;
    return days;
  };

  const duration = calculateDuration();

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (duration > availableLeaves) {
      setMessage(`❌ Insufficient leaves. Available: ${availableLeaves}, Requested: ${duration}`);
      setMessageType('error');
      return;
    }

    try {
      setLoading(true);
      setMessage('');

      await leaveService.applyForLeave({
        employeeName: userProfile.name,
        startDate: formData.startDate,
        endDate: formData.endDate,
        halfDay: formData.halfDay,
        halfDayType: formData.halfDayType,
        reason: formData.reason,
        substituteEmployee: formData.substituteEmployee
      });

      setMessage('✅ Leave application submitted! Awaiting approval.');
      setMessageType('success');
      
      // Reset form
      setFormData({
        startDate: '',
        endDate: '',
        halfDay: false,
        halfDayType: 'morning',
        reason: '',
        substituteEmployee: ''
      });

      // Reload available leaves
      loadAvailableLeaves();
      
      setLoading(false);
    } catch (error) {
      setMessage('❌ ' + error.message);
      setMessageType('error');
      setLoading(false);
    }
  };

  return (
    <div className="leave-container">
      <div className="leave-header">
        <h2>📝 Apply for Leave</h2>
        <p>Current Month Available: <strong>{availableLeaves} days</strong></p>
      </div>

      {message && (
        <div className={`leave-message leave-message-${messageType}`}>
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="leave-form">
        <div className="form-group">
          <label>Start Date *</label>
          <input
            type="date"
            required
            value={formData.startDate}
            onChange={(e) => setFormData({...formData, startDate: e.target.value})}
          />
        </div>

        <div className="form-group">
          <label>End Date *</label>
          <input
            type="date"
            required
            value={formData.endDate}
            onChange={(e) => setFormData({...formData, endDate: e.target.value})}
          />
        </div>

        {duration > 0 && (
          <div className="leave-info">
            Duration: <strong>{duration} day(s)</strong>
          </div>
        )}

        <div className="form-group checkbox">
          <label>
            <input
              type="checkbox"
              checked={formData.halfDay}
              onChange={(e) => setFormData({...formData, halfDay: e.target.checked})}
            />
            Half Day
          </label>
        </div>

        {formData.halfDay && (
          <div className="form-group">
            <label>Half Day Type</label>
            <select
              value={formData.halfDayType}
              onChange={(e) => setFormData({...formData, halfDayType: e.target.value})}
            >
              <option value="morning">Morning</option>
              <option value="afternoon">Afternoon</option>
            </select>
          </div>
        )}

        <div className="form-group">
          <label>Reason for Leave *</label>
          <textarea
            required
            rows="4"
            placeholder="Provide reason for your leave application"
            value={formData.reason}
            onChange={(e) => setFormData({...formData, reason: e.target.value})}
          />
        </div>

        <div className="form-group">
          <label>Substitute Employee (Optional)</label>
          <input
            type="text"
            placeholder="Name of colleague covering your work"
            value={formData.substituteEmployee}
            onChange={(e) => setFormData({...formData, substituteEmployee: e.target.value})}
          />
        </div>

        <button type="submit" className="btn btn-leave-apply" disabled={loading}>
          {loading ? '⏳ Submitting...' : '📤 Submit Application'}
        </button>
      </form>
    </div>
  );
}

export default LeaveApplicationForm;
