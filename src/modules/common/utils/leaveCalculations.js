/**
 * Leave Calculations
 * 
 * All leave logic isolated here
 * Easy to update or test
 */

import { getFinancialYear, getDateDifference, isWeekend } from './dateUtils';

// Calculate number of working days (excluding weekends)
export const calculateWorkingDays = (startDate, endDate) => {
  let count = 0;
  const current = new Date(startDate);

  while (current <= endDate) {
    if (!isWeekend(current)) {
      count++;
    }
    current.setDate(current.getDate() + 1);
  }

  return count;
};

// Calculate leave days considering weekends
export const calculateLeaveDays = (startDate, endDate) => {
  // This can be customized based on company policy
  // Option 1: Count all days (including weekends)
  // Option 2: Count only working days (exclude weekends)
  
  // Currently: Count only working days (most common)
  return calculateWorkingDays(startDate, endDate);
};

// Validate leave application
export const validateLeave = (startDate, endDate, currentBalance, leaveDays) => {
  const errors = [];

  // Check dates are valid
  if (new Date(startDate) > new Date(endDate)) {
    errors.push('Start date must be before end date');
  }

  // Check not in past
  if (new Date(startDate) < new Date()) {
    errors.push('Cannot apply for leave in the past');
  }

  // Check sufficient balance
  if (leaveDays > currentBalance) {
    errors.push(`Insufficient leave balance. You have ${currentBalance} days left`);
  }

  // Check minimum 1 day
  if (leaveDays < 1) {
    errors.push('Leave must be at least 1 day');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

// Calculate leave balance
export const calculateLeaveBalance = (allocatedDays, usedDays) => {
  const balance = allocatedDays - usedDays;
  return Math.max(0, balance); // Don't go negative
};

// Get leave breakdown by type
export const getLeaveBreakdown = (approvedLeaves) => {
  const breakdown = {
    paid: { used: 0, applied: 0 },
    unpaid: { used: 0, applied: 0 },
    sick: { used: 0, applied: 0 },
    optional: { used: 0, applied: 0 },
  };

  approvedLeaves.forEach(leave => {
    if (leave.status === 'approved') {
      breakdown[leave.leaveType].used += leave.numberOfDays;
    } else if (leave.status === 'pending') {
      breakdown[leave.leaveType].applied += leave.numberOfDays;
    }
  });

  return breakdown;
};

// Check if employee is on leave on a specific date
export const isEmployeeOnLeave = (date, approvedLeaves) => {
  const checkDate = new Date(date);
  checkDate.setHours(0, 0, 0, 0);

  return approvedLeaves.some(leave => {
    if (leave.status !== 'approved') return false;

    const startDate = new Date(leave.startDate);
    const endDate = new Date(leave.endDate);
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(0, 0, 0, 0);

    return checkDate >= startDate && checkDate <= endDate;
  });
};

// Calculate leaves taken this financial year
export const calculateLeavesTakenThisYear = (leaves) => {
  const currentFinancialYear = getFinancialYear();
  
  return leaves
    .filter(leave => {
      if (leave.status !== 'approved') return false;
      const leaveYear = getFinancialYear(new Date(leave.startDate));
      return leaveYear === currentFinancialYear;
    })
    .reduce((total, leave) => total + leave.numberOfDays, 0);
};

// Get leave balance update history
export const getLeaveHistoryForDisplay = (leaves) => {
  return leaves
    .filter(leave => leave.status === 'approved')
    .map(leave => ({
      id: leave.id,
      type: leave.leaveType,
      days: leave.numberOfDays,
      period: `${formatDate(leave.startDate)} - ${formatDate(leave.endDate)}`,
      approvedAt: leave.approvedAt,
    }))
    .sort((a, b) => new Date(b.approvedAt) - new Date(a.approvedAt));
};

// Helper: Format date for display
const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
  });
};

// Check overlap with existing leaves
export const checkLeaveOverlap = (startDate, endDate, existingLeaves) => {
  const checkStart = new Date(startDate);
  const checkEnd = new Date(endDate);
  checkStart.setHours(0, 0, 0, 0);
  checkEnd.setHours(0, 0, 0, 0);

  const overlappingLeaves = existingLeaves.filter(leave => {
    if (leave.status !== 'approved' && leave.status !== 'pending') return false;

    const existingStart = new Date(leave.startDate);
    const existingEnd = new Date(leave.endDate);
    existingStart.setHours(0, 0, 0, 0);
    existingEnd.setHours(0, 0, 0, 0);

    return !(checkEnd < existingStart || checkStart > existingEnd);
  });

  return overlappingLeaves.length > 0 ? overlappingLeaves : null;
};

// Calculate total leave cost (if any)
export const calculateLeaveCost = (numberOfDays, costPerDay = 0) => {
  return numberOfDays * costPerDay;
};
