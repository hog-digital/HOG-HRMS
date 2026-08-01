/**
 * Date Utilities
 * 
 * Helper functions for date operations
 * Centralizes date logic for consistency
 */

// Format date to YYYY-MM-DD
export const formatDateISO = (date) => {
  const d = new Date(date);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
};

// Format date to readable format
export const formatDateReadable = (date) => {
  const d = new Date(date);
  return d.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

// Format time to HH:MM format
export const formatTime = (date) => {
  const d = new Date(date);
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

// Get number of days between two dates
export const getDateDifference = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  const timeDifference = end - start;
  const dayDifference = timeDifference / (1000 * 60 * 60 * 24);
  return Math.ceil(dayDifference) + 1; // Include both start and end dates
};

// Check if date is weekend
export const isWeekend = (date) => {
  const d = new Date(date);
  const day = d.getDay();
  return day === 0 || day === 6; // Sunday or Saturday
};

// Get start of day
export const getStartOfDay = (date = new Date()) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

// Get end of day
export const getEndOfDay = (date = new Date()) => {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
};

// Get financial year based on date
export const getFinancialYear = (date = new Date()) => {
  const year = date.getFullYear();
  const month = date.getMonth();
  
  // If month is April (3) or later, financial year starts this year
  if (month >= 3) {
    return `${year}-${year + 1}`;
  }
  // Otherwise, it started last year
  return `${year - 1}-${year}`;
};

// Get financial year start date (Apr 1)
export const getFinancialYearStart = (date = new Date()) => {
  const year = date.getFullYear();
  const month = date.getMonth();
  
  if (month >= 3) {
    return new Date(`${year}-04-01`);
  }
  return new Date(`${year - 1}-04-01`);
};

// Get financial year end date (Mar 31)
export const getFinancialYearEnd = (date = new Date()) => {
  const year = date.getFullYear();
  const month = date.getMonth();
  
  if (month >= 3) {
    return new Date(`${year + 1}-03-31`);
  }
  return new Date(`${year}-03-31`);
};

// Check if date is today
export const isToday = (date) => {
  const today = new Date();
  const d = new Date(date);
  return (
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear()
  );
};

// Get month name
export const getMonthName = (monthIndex) => {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return months[monthIndex];
};

// Get day name
export const getDayName = (date) => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[new Date(date).getDay()];
};

// Add days to date
export const addDaysToDate = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

// Get current month start and end
export const getCurrentMonthRange = () => {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), 1);
  const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return { start, end };
};

// Get previous month range
export const getPreviousMonthRange = () => {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const end = new Date(today.getFullYear(), today.getMonth(), 0);
  return { start, end };
};
