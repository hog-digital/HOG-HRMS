/**
 * REVISED LEAVE MANAGEMENT SERVICE
 * - 1 leave per month
 * - Carryforward to next month only
 * - Can use current + past only (NOT future)
 * - Month-end salary adjustment
 */

import {
  collection,
  query,
  where,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
  addDoc,
  serverTimestamp,
  orderBy,
} from 'firebase/firestore';
import { db, auth } from '../config/firebase';

export const leaveService = {

  // ============================================================================
  // INITIALIZE - Create leave balance for new employee (Apr 1 or hire date)
  // ============================================================================

  initializeLeaveBalance: async (userId, startMonth = 'April') => {
    try {
      const balanceRef = doc(db, 'leaveBalances', userId);
      
      // Initialize for entire year (12 months, 1 leave each)
      const months = [
        'April', 'May', 'June', 'July', 'August', 'September',
        'October', 'November', 'December', 'January', 'February', 'March'
      ];
      
      const monthlyData = {};
      months.forEach(month => {
        monthlyData[month] = {
          allocated: 1,
          used: 0,
          carryforward: 0
        };
      });

      await setDoc(balanceRef, {
        userId: userId,
        year: 2026,
        totalAllocation: 12, // 12 leaves per year
        totalUsed: 0,
        totalRemaining: 12,
        currentMonth: startMonth,
        
        // Monthly breakdown
        monthly: monthlyData,
        
        // History of changes
        history: [{
          action: 'initialized',
          timestamp: serverTimestamp(),
          month: startMonth,
          details: 'Leave balance initialized for financial year'
        }],
        
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      return true;
    } catch (error) {
      throw new Error(`Failed to initialize leave balance: ${error.message}`);
    }
  },

  // ============================================================================
  // GET LEAVE BALANCE - Get current month's available leaves
  // ============================================================================

  getLeaveBalance: async (userId) => {
    try {
      const docRef = doc(db, 'leaveBalances', userId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() };
      }
      
      return null;
    } catch (error) {
      throw new Error(`Failed to fetch leave balance: ${error.message}`);
    }
  },

  // Get available leaves for THIS month (current + past carryover only)
  getAvailableLeavesForMonth: async (userId, month) => {
    try {
      const balance = await leaveService.getLeaveBalance(userId);
      
      if (!balance) return 0;

      const monthData = balance.monthly[month];
      if (!monthData) return 0;

      // Available = this month allocated - used + carryforward from past
      const available = (monthData.allocated - monthData.used) + monthData.carryforward;
      
      return available;
    } catch (error) {
      throw new Error(`Failed to calculate available leaves: ${error.message}`);
    }
  },

  // ============================================================================
  // APPLY FOR LEAVE - Employee applies for leave
  // ============================================================================

  applyForLeave: async (leaveData) => {
    try {
      const userId = auth.currentUser.uid;
      const balance = await leaveService.getLeaveBalance(userId);

      if (!balance) {
        throw new Error('Leave balance not initialized');
      }

      // Calculate duration
      const start = new Date(leaveData.startDate);
      const end = new Date(leaveData.endDate);
      let duration = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
      
      if (leaveData.halfDay) {
        duration = 0.5;
      }

      // Get current month
      const currentMonth = new Date().toLocaleString('default', { month: 'long' });
      
      // Check available leaves (current + past only, NOT future)
      const available = await leaveService.getAvailableLeavesForMonth(userId, currentMonth);
      
      if (duration > available) {
        throw new Error(`Insufficient leaves. Available: ${available}, Requested: ${duration}`);
      }

      // Create leave application
      const applicationRef = await addDoc(collection(db, 'leaveApplications'), {
        employeeId: userId,
        employeeName: leaveData.employeeName,
        startDate: leaveData.startDate,
        endDate: leaveData.endDate,
        month: currentMonth,
        duration: duration,
        halfDay: leaveData.halfDay || false,
        halfDayType: leaveData.halfDayType || null,
        reason: leaveData.reason,
        status: 'pending',
        appliedDate: serverTimestamp(),
        approvedBy: null,
        approvalDate: null,
        comments: '',
        substituteEmployee: leaveData.substituteEmployee || null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      // Log to audit
      await addDoc(collection(db, 'leaveAuditLog'), {
        employeeId: userId,
        action: 'leave_applied',
        leaveApplicationId: applicationRef.id,
        month: currentMonth,
        duration: duration,
        reason: leaveData.reason,
        timestamp: serverTimestamp()
      });

      return { id: applicationRef.id };
    } catch (error) {
      throw new Error(`Failed to apply for leave: ${error.message}`);
    }
  },

  // ============================================================================
  // APPROVE LEAVE - Admin approves leave and deducts from balance
  // ============================================================================

  approveLeave: async (leaveApplicationId, comments) => {
    try {
      const adminId = auth.currentUser.uid;
      const appRef = doc(db, 'leaveApplications', leaveApplicationId);
      const appSnap = await getDoc(appRef);

      if (!appSnap.exists()) {
        throw new Error('Leave application not found');
      }

      const application = appSnap.data();
      const userId = application.employeeId;
      const month = application.month;
      const duration = application.duration;

      // Get balance
      const balance = await leaveService.getLeaveBalance(userId);
      if (!balance) {
        throw new Error('Leave balance not found');
      }

      // Update application
      await updateDoc(appRef, {
        status: 'approved',
        approvedBy: adminId,
        approvalDate: serverTimestamp(),
        comments: comments,
        updatedAt: serverTimestamp()
      });

      // Deduct from leave balance
      const monthData = balance.monthly[month];
      const carryforwardUsed = Math.max(0, duration - (monthData.allocated - monthData.used));
      const currentMonthUsed = duration - carryforwardUsed;

      await updateDoc(doc(db, 'leaveBalances', userId), {
        'monthly.' + month + '.used': (monthData.used || 0) + currentMonthUsed,
        'monthly.' + month + '.carryforward': Math.max(0, (monthData.carryforward || 0) - carryforwardUsed),
        totalUsed: (balance.totalUsed || 0) + duration,
        totalRemaining: (balance.totalRemaining || 0) - duration,
        updatedAt: serverTimestamp(),
        history: [
          ...(balance.history || []),
          {
            action: 'leave_approved',
            timestamp: serverTimestamp(),
            month: month,
            duration: duration,
            leaveId: leaveApplicationId,
            adminId: adminId
          }
        ]
      });

      // Log to audit
      await addDoc(collection(db, 'leaveAuditLog'), {
        employeeId: userId,
        adminId: adminId,
        action: 'leave_approved',
        leaveApplicationId: leaveApplicationId,
        month: month,
        duration: duration,
        timestamp: serverTimestamp()
      });

      return true;
    } catch (error) {
      throw new Error(`Failed to approve leave: ${error.message}`);
    }
  },

  // ============================================================================
  // REJECT LEAVE
  // ============================================================================

  rejectLeave: async (leaveApplicationId, comments) => {
    try {
      const adminId = auth.currentUser.uid;
      const appRef = doc(db, 'leaveApplications', leaveApplicationId);
      const appSnap = await getDoc(appRef);

      if (!appSnap.exists()) {
        throw new Error('Leave application not found');
      }

      const application = appSnap.data();

      await updateDoc(appRef, {
        status: 'rejected',
        approvedBy: adminId,
        approvalDate: serverTimestamp(),
        comments: comments,
        updatedAt: serverTimestamp()
      });

      // Log to audit
      await addDoc(collection(db, 'leaveAuditLog'), {
        employeeId: application.employeeId,
        adminId: adminId,
        action: 'leave_rejected',
        leaveApplicationId: leaveApplicationId,
        reason: comments,
        timestamp: serverTimestamp()
      });

      return true;
    } catch (error) {
      throw new Error(`Failed to reject leave: ${error.message}`);
    }
  },

  // ============================================================================
  // GET LEAVE APPLICATIONS
  // ============================================================================

  getLeaveApplications: async (userId) => {
    try {
      const q = query(
        collection(db, 'leaveApplications'),
        where('employeeId', '==', userId),
        orderBy('appliedDate', 'desc')
      );
      
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      throw new Error(`Failed to fetch leave applications: ${error.message}`);
    }
  },

  // Get all leave applications for admin
  getAllLeaveApplications: async () => {
    try {
      const q = query(
        collection(db, 'leaveApplications'),
        orderBy('appliedDate', 'desc')
      );
      
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      throw new Error(`Failed to fetch all applications: ${error.message}`);
    }
  },

  // Get pending approvals
  getPendingLeaveApplications: async () => {
    try {
      const q = query(
        collection(db, 'leaveApplications'),
        where('status', '==', 'pending'),
        orderBy('appliedDate', 'desc')
      );
      
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      throw new Error(`Failed to fetch pending applications: ${error.message}`);
    }
  },

  // ============================================================================
  // MONTH END - Salary adjustment
  // ============================================================================

  calculateMonthEndLeaveAdjustment: async (userId, month, salary, actionType) => {
    try {
      // actionType: 'use_leaves' | 'unpaid_leave' | 'no_adjustment'
      
      const balance = await leaveService.getLeaveBalance(userId);
      if (!balance) throw new Error('Balance not found');

      const monthData = balance.monthly[month];
      const remainingLeaves = (monthData.allocated - monthData.used) + monthData.carryforward;

      let adjustment = 0;

      if (actionType === 'use_leaves' && remainingLeaves > 0) {
        // User chooses to use remaining leaves
        adjustment = 0; // No salary deduction
      } else if (actionType === 'unpaid_leave') {
        // Unpaid leave - deduct from salary
        const dailySalary = salary / 30;
        adjustment = -dailySalary * remainingLeaves;
      }
      // else: no_adjustment - salary stays same

      return {
        remainingLeaves: remainingLeaves,
        originalSalary: salary,
        adjustmentAmount: adjustment,
        finalSalary: salary + adjustment,
        actionType: actionType
      };
    } catch (error) {
      throw new Error(`Failed to calculate adjustment: ${error.message}`);
    }
  },

  // Apply month-end adjustment
  applyMonthEndAdjustment: async (userId, month, adjustment) => {
    try {
      const balance = await leaveService.getLeaveBalance(userId);
      if (!balance) throw new Error('Balance not found');

      const monthData = balance.monthly[month];
      
      // If using leaves, carryforward doesn't apply
      if (adjustment.actionType === 'use_leaves') {
        monthData.used = monthData.allocated; // Mark month as fully used
        monthData.carryforward = 0;
      }

      // Move to next month's carryforward
      const nextMonth = leaveService.getNextMonth(month);
      if (nextMonth && balance.monthly[nextMonth]) {
        balance.monthly[nextMonth].carryforward = (monthData.allocated - monthData.used) + monthData.carryforward;
      }

      await updateDoc(doc(db, 'leaveBalances', userId), {
        monthly: balance.monthly,
        updatedAt: serverTimestamp(),
        history: [
          ...(balance.history || []),
          {
            action: 'month_end_adjustment',
            timestamp: serverTimestamp(),
            month: month,
            type: adjustment.actionType,
            salaryAdjustment: adjustment.adjustmentAmount
          }
        ]
      });

      return true;
    } catch (error) {
      throw new Error(`Failed to apply adjustment: ${error.message}`);
    }
  },

  // Helper: Get next month
  getNextMonth: (currentMonth) => {
    const months = [
      'April', 'May', 'June', 'July', 'August', 'September',
      'October', 'November', 'December', 'January', 'February', 'March'
    ];
    
    const index = months.indexOf(currentMonth);
    return index >= 0 && index < 11 ? months[index + 1] : null;
  },

  // ============================================================================
  // ADMIN - Manage leave balance
  // ============================================================================

  adminAdjustLeaveBalance: async (userId, month, adjustment, reason) => {
    try {
      const adminId = auth.currentUser.uid;
      const balance = await leaveService.getLeaveBalance(userId);
      
      if (!balance) throw new Error('Balance not found');

      const monthData = balance.monthly[month];
      const oldValue = monthData.allocated;
      const newValue = oldValue + adjustment;

      await updateDoc(doc(db, 'leaveBalances', userId), {
        'monthly.' + month + '.allocated': Math.max(0, newValue),
        totalAllocation: Math.max(0, (balance.totalAllocation || 12) + adjustment),
        updatedAt: serverTimestamp(),
        history: [
          ...(balance.history || []),
          {
            action: 'admin_adjustment',
            timestamp: serverTimestamp(),
            month: month,
            oldValue: oldValue,
            newValue: newValue,
            adjustment: adjustment,
            reason: reason,
            adminId: adminId
          }
        ]
      });

      // Log to audit
      await addDoc(collection(db, 'leaveAuditLog'), {
        employeeId: userId,
        adminId: adminId,
        action: 'balance_adjusted',
        month: month,
        adjustment: adjustment,
        reason: reason,
        timestamp: serverTimestamp()
      });

      return true;
    } catch (error) {
      throw new Error(`Failed to adjust balance: ${error.message}`);
    }
  }
};

export default leaveService;
