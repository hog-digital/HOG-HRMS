import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { attendanceService } from '../services/firebaseService';
import '../styles/AttendancePage.css';

function AttendancePage() {
  const navigate = useNavigate();
  const { userProfile } = useContext(AuthContext);
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info');

  useEffect(() => {
    if (userProfile?.uid) {
      const today = new Date().toLocaleDateString();
      attendanceService.getAttendanceByDate(userProfile?.uid, today)
        .then(data => setAttendance(data || {}))
        .catch(error => {
          setMessage('Error loading attendance: ' + error.message);
          setMessageType('error');
        });
    }
  }, [userProfile?.uid]);

  const calculateHours = (checkInTime, checkOutTime, breakTime = 0) => {
    const checkIn = new Date(checkInTime).getTime();
    const checkOut = new Date(checkOutTime).getTime();
    const totalMilliseconds = checkOut - checkIn - breakTime;
    const hours = (totalMilliseconds / (1000 * 60 * 60)).toFixed(2);
    return hours;
  };

  const handleCheckIn = async () => {
    try {
      setLoading(true);
      setMessage('');

      if (!navigator.geolocation) {
        setMessage('❌ GPS not available on this device');
        setMessageType('error');
        setLoading(false);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            const checkInTime = new Date();

            await attendanceService.checkIn(userProfile?.uid, {
              checkInTime,
              checkInLocation: { latitude, longitude },
            });

            setAttendance({
              checkInTime,
              checkInLocation: { latitude, longitude },
              onBreak: false,
              totalBreakTime: 0,
            });

            setMessage('✅ Check In Successful!');
            setMessageType('success');
          } catch (error) {
            setMessage('❌ Error: ' + error.message);
            setMessageType('error');
          }
          setLoading(false);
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

  const handleTakeBreak = () => {
    if (!attendance?.checkInTime) {
      setMessage('❌ Not checked in!');
      setMessageType('error');
      return;
    }
    if (attendance?.onBreak) {
      setMessage('❌ Already on break!');
      setMessageType('error');
      return;
    }

    setAttendance({
      ...attendance,
      onBreak: true,
      breakStartTime: new Date(),
    });
    setMessage('✅ Break Started');
    setMessageType('success');
  };

  const handleResumeWork = () => {
    if (!attendance?.onBreak) {
      setMessage('❌ Not on break!');
      setMessageType('error');
      return;
    }

    const breakDuration = new Date() - new Date(attendance.breakStartTime);
    const totalBreak = (attendance.totalBreakTime || 0) + breakDuration;

    setAttendance({
      ...attendance,
      onBreak: false,
      totalBreakTime: totalBreak,
    });
    setMessage('✅ Resumed Work');
    setMessageType('success');
  };

  const handleCheckOut = async () => {
    if (!attendance?.checkInTime) {
      setMessage('❌ Not checked in!');
      setMessageType('error');
      return;
    }
    if (attendance?.onBreak) {
      setMessage('❌ Still on break. Resume first!');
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
        setLoading(false);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            const checkOutTime = new Date();
            const actualHours = calculateHours(
              attendance.checkInTime,
              checkOutTime,
              attendance.totalBreakTime || 0
            );

            setAttendance({
              ...attendance,
              checkOutTime,
              checkOutLocation: { latitude, longitude },
              actualWorkingHours: parseFloat(actualHours),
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

  return (
    <div className="attendance-container">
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
      <h2 style={{ margin: 0, fontSize: '24px' }}>HOG Digital HRMS</h2>
    </div>
  </div>
        <div className="nav-right">
          <button onClick={() => navigate('/dashboard')} className="back-btn">
            Back to Dashboard
          </button>
        </div>
      </nav>

      <div className="attendance-content">
        <h1>📊 Attendance</h1>

        {message && (
          <div className={`message message-${messageType}`}>
            {message}
          </div>
        )}

        <div className="status-card">
          <h3>Today's Status</h3>
          <div className="status-info">
            <span className="status-label">Check In:</span>
            <span>{attendance?.checkInTime ? new Date(attendance.checkInTime).toLocaleTimeString() : 'Not Checked In'}</span>
          </div>

          {attendance?.onBreak && (
            <div className="status-info">
              <span className="status-label">Status:</span>
              <span>🟠 On Break</span>
            </div>
          )}

          {!attendance?.onBreak && attendance?.checkInTime && (
            <div className="status-info">
              <span className="status-label">Status:</span>
              <span>🟢 Working</span>
            </div>
          )}

          {attendance?.checkOutTime && (
            <div className="status-info">
              <span className="status-label">Check Out:</span>
              <span>{new Date(attendance.checkOutTime).toLocaleTimeString()}</span>
            </div>
          )}

          {attendance?.actualWorkingHours && (
            <div className="status-info">
              <span className="status-label">Working Hours:</span>
              <span>{attendance.actualWorkingHours} hrs</span>
            </div>
          )}
        </div>

        <div className="buttons-group">
          <button
            onClick={handleCheckIn}
            disabled={attendance?.checkInTime || loading}
            className="btn btn-primary"
          >
            {loading ? '⏳ Loading...' : '✅ Check In'}
          </button>

          <button
            onClick={handleTakeBreak}
            disabled={!attendance?.checkInTime || attendance?.onBreak || attendance?.checkOutTime || loading}
            className="btn btn-warning"
          >
            ☕ Take Break
          </button>

          <button
            onClick={handleResumeWork}
            disabled={!attendance?.onBreak || loading}
            className="btn btn-info"
          >
            ▶️ Resume Work
          </button>

          <button
            onClick={handleCheckOut}
            disabled={!attendance?.checkInTime || attendance?.checkOutTime || loading}
            className="btn btn-danger"
          >
            {loading ? '⏳ Loading...' : '🛑 Check Out'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default AttendancePage;