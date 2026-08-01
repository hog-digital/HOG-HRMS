import { useState } from 'react';
import { attendanceService } from '../../../services/firebaseService';

/**
 * useAttendance Hook
 * 
 * Handles check-in, check-out, and attendance history
 * Usage: const { checkIn, checkOut, loading, error } = useAttendance()
 */

export const useAttendance = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const checkIn = async (userId, email, location) => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await attendanceService.checkIn(userId, email, location);
      setSuccess('Checked in successfully!');
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const checkOut = async (userId, email, location) => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await attendanceService.checkOut(userId, email, location);
      setSuccess('Checked out successfully!');
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const getAttendanceHistory = async (userId, startDate, endDate) => {
    setLoading(true);
    setError(null);

    try {
      const records = await attendanceService.getAttendanceHistory(userId, startDate, endDate);
      return records;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const getAttendanceByDate = async (userId, date) => {
    setLoading(true);
    setError(null);

    try {
      const record = await attendanceService.getAttendanceByDate(userId, date);
      return record;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    checkIn,
    checkOut,
    getAttendanceHistory,
    getAttendanceByDate,
    loading,
    error,
    success,
  };
};
