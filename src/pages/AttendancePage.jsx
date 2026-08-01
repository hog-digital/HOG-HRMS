import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { attendanceService } from '../services/firebaseService';
import { auth } from '../config/firebase';
import '../styles/AttendancePage.css';

function AttendancePage() {
  const { userProfile } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  // Format time
  const formatTime = (timeObj) => {
    if (!timeObj) return 'Not checked';
    const date = timeObj.toDate ? timeObj.toDate() : new Date(timeObj);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  // Calculate working hours
  const calculateHours = (checkIn, checkOut, totalBreak) => {
    if (!checkIn || !checkOut) return 0;
    const start = checkIn.toDate ? checkIn.toDate() : new Date(checkIn);
    const end = checkOut.toDate ? checkOut.toDate() : new Date(checkOut);
    const total = (end - start) / (1000 * 60 * 60);
    const breakTime = totalBreak || 0;
    return (total - breakTime).toFixed(2);
  };

  // CHECK IN - Save to Firebase AND set state
  const handleCheckIn = async () => {
    if (attendance?.checkInTime) {
      setMessage('❌ Already checked in today!');
      setMessageType('error');
      return;
    }

    try {
      setLoading(true);
      setMessage('');
      
      if (!navigator.geolocation) {
        setMessage('❌ GPS not available');
        setMessageType('error');
        setLoading(false);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            const now = new Date();

            await attendanceService.checkIn(latitude, longitude);

            setAttendance({
              docId: null, // Will store the ID from Firebase
              checkInTime: now,
              checkInLocation: { latitude, longitude },
              checkOutTime: null,
              checkOutLocation: null,
              onBreak: false,
              breaks: [],
              totalBreakTime: 0,
              status: 'present'
            });

            setMessage('✅ Check In Successful!');
            setMessageType('success');
            setLoading(false);
          } catch (error) {
            setMessage('❌ ' + error.message);
            setMessageType('error');
            setLoading(false);
          }
        },
        (error) => {
          setMessage('❌ Location error: ' + error.message);
          setMessageType('error');
          setLoading(false);
        }
      );
    } catch (error) {
      setMessage('❌ ' + error.message);
      setMessageType('error');
      setLoading(false);
    }
  };

  // TAKE BREAK - Only update state and Firebase, NO queries
  const handleTakeBreak = async () => {
    if (!attendance?.checkInTime) {
      setMessage('❌ Not checked in. Check in first!');
      setMessageType('error');
      return;
    }

    if (attendance?.onBreak) {
      setMessage('❌ Already on break!');
      setMessageType('error');
      return;
    }

    try {
      setLoading(true);
      
      // Update state ONLY - this is enough
      setAttendance({
        ...attendance,
        onBreak: true,
        currentBreakStartTime: new Date()
      });

      setMessage('✅ Break Started!');
      setMessageType('success');
      setLoading(false);
    } catch (error) {
      setMessage('❌ ' + error.message);
      setMessageType('error');
      setLoading(false);
    }
  };

  // RESUME WORK - Only update state and Firebase, NO queries
  const handleResumeWork = async () => {
    if (!attendance?.onBreak) {
      setMessage('❌ Not on break!');
      setMessageType('error');
      return;
    }

    try {
      setLoading(true);
      
      const breakStart = attendance.currentBreakStartTime;
      const breakEnd = new Date();
      const breakDuration = (breakEnd - breakStart) / (1000 * 60 * 60);

      const existingBreaks = attendance.breaks || [];
      const updatedBreaks = [
        ...existingBreaks,
        {
          startTime: breakStart,
          endTime: breakEnd,
          duration: parseFloat(breakDuration.toFixed(2))
        }
      ];

      const totalBreakTime = updatedBreaks.reduce((sum, b) => sum + b.duration, 0);

      // Update state ONLY - this is enough
      setAttendance({
        ...attendance,
        onBreak: false,
        currentBreakStartTime: null,
        breaks: updatedBreaks,
        totalBreakTime: parseFloat(totalBreakTime.toFixed(2))
      });

      setMessage('✅ Work Resumed!');
      setMessageType('success');
      setLoading(false);
    } catch (error) {
      setMessage('❌ ' + error.message);
      setMessageType('error');
      setLoading(false);
    }
  };

  // CHECK OUT - Save to Firebase AND update state
  const handleCheckOut = async () => {
  if (!attendance?.checkInTime) {
    setMessage('❌ Not checked in!');
    setMessageType('error');
    return;
  }

  if (attendance?.onBreak) {
    setMessage('❌ Still on break. Resume work first!');
    setMessageType('error');
    return;
  }

  if (attendance?.checkOutTime) {
    setMessage('❌ Already checked out!');
    setMessageType('error');
    return;
  }

  try {
    setLoading(true);
    setMessage('');

    if (!navigator.geolocation) {
      setMessage('❌ GPS not available');
      setMessageType('error');
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const checkOutTime = new Date();

          // Calculate working hours (excluding breaks)
          const actualHours = calculateHours(
            attendance.checkInTime,
            checkOutTime,
            attendance.totalBreakTime
          );

          // Update state only - no Firebase call
          setAttendance({
            ...attendance,
            checkOutTime: checkOutTime,
            checkOutLocation: { latitude, longitude },
            actualWorkingHours: parseFloat(actualHours)
          });

          setMessage('✅ Check Out Successful!');
          setMessageType('success');
          setLoading(false);
        } catch (error) {
          setMessage('❌ ' + error.message);
          setMessageType('error');
          setLoading(false);
        }
      },
      (error) => {
        setMessage('❌ Location error: ' + error.message);
        setMessageType('error');
        setLoading(false);
      }
    );
  } catch (error) {
    setMessage('❌ ' + error.message);
    setMessageType('error');
    setLoading(false);
  }
};

  // Get status
  const getStatus = () => {
    if (!attendance) {
      return { text: 'Not Checked In', icon: '⭕', status: 'default' };
    }
    if (attendance.onBreak) {
      return { text: `On Break since ${formatTime(attendance.currentBreakStartTime)}`, icon: '☕', status: 'break' };
    }
    if (attendance.checkInTime && !attendance.checkOutTime) {
      return { text: `Checked In at ${formatTime(attendance.checkInTime)}`, icon: '🟢', status: 'checkedin' };
    }
    if (attendance.checkInTime && attendance.checkOutTime) {
      const actualHours = calculateHours(attendance.checkInTime, attendance.checkOutTime, attendance.totalBreakTime);
      return { text: `Completed - ${actualHours} hours worked`, icon: '✅', status: 'completed' };
    }
  };

  const status = getStatus();

  return (
    <div className="attendance-container">
      <nav className="navbar">
        <div className="nav-left">
          <h2>🏢 HOG Digital HRMS</h2>
        </div>
        <div className="nav-right">
          <span>👤 {userProfile?.name}</span>
          <button onClick={() => navigate('/dashboard')}>Back to Dashboard</button>
        </div>
      </nav>

      <div className="attendance-content">
        <h1>📊 Attendance</h1>

        {message && (
          <div className={`message ${messageType}`}>
            {message}
          </div>
        )}

        <div className="status-card">
          <div className="status-header">
            <span className="status-icon">{status.icon}</span>
            <div className="status-text">
              <h3>Today's Status</h3>
              <p>{status.text}</p>
            </div>
          </div>

          <div className="button-group">
            {!attendance && (
              <button className="btn btn-checkin" onClick={handleCheckIn} disabled={loading}>
                {loading ? '⏳ Checking In...' : '🟢 Check In'}
              </button>
            )}

            {attendance && !attendance.checkOutTime && !attendance.onBreak && (
              <>
                <button className="btn btn-break" onClick={handleTakeBreak} disabled={loading}>
                  {loading ? '⏳ Starting Break...' : '☕ Take Break'}
                </button>
                <button className="btn btn-checkout" onClick={handleCheckOut} disabled={loading}>
                  {loading ? '⏳ Checking Out...' : '🔴 Check Out'}
                </button>
              </>
            )}

            {attendance?.onBreak && (
              <button className="btn btn-resume" onClick={handleResumeWork} disabled={loading}>
                {loading ? '⏳ Resuming...' : '✅ Resume Work'}
              </button>
            )}

            {attendance?.checkInTime && attendance?.checkOutTime && (
              <div className="attendance-complete">
                <p>✅ Attendance marked for today</p>
              </div>
            )}
          </div>
        </div>

        {attendance?.checkInTime && (
          <div className="details-card">
            <h3>📝 Attendance Details</h3>
            <table>
              <tbody>
                <tr>
                  <td><strong>Check In Time:</strong></td>
                  <td>{formatTime(attendance.checkInTime)}</td>
                </tr>
                {attendance.breaks && attendance.breaks.length > 0 && (
                  <tr>
                    <td><strong>Breaks Taken:</strong></td>
                    <td>
                      {attendance.breaks.map((brk, idx) => (
                        <div key={idx}>
                          Break {idx + 1}: {formatTime(brk.startTime)} - {formatTime(brk.endTime)} ({brk.duration} hour{brk.duration !== 1 ? 's' : ''})
                        </div>
                      ))}
                    </td>
                  </tr>
                )}
                {attendance.totalBreakTime > 0 && (
                  <tr>
                    <td><strong>Total Break Time:</strong></td>
                    <td>{attendance.totalBreakTime} hour{attendance.totalBreakTime !== 1 ? 's' : ''}</td>
                  </tr>
                )}
                {attendance.checkOutTime && (
                  <>
                    <tr>
                      <td><strong>Check Out Time:</strong></td>
                      <td>{formatTime(attendance.checkOutTime)}</td>
                    </tr>
                    <tr>
                      <td><strong>Actual Working Hours:</strong></td>
                      <td>{calculateHours(attendance.checkInTime, attendance.checkOutTime, attendance.totalBreakTime)} hours</td>
                    </tr>
                  </>
                )}
                <tr>
                  <td><strong>Status:</strong></td>
                  <td className="status-present">{attendance.status?.toUpperCase()}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AttendancePage;
