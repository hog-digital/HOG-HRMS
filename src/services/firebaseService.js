/**
 * FIREBASE SERVICE
 * 
 * ⚠️ IMPORTANT PRINCIPLE: ALL Firebase operations go here.
 * NO direct Firebase calls in components.
 * This makes the app easy to maintain and modify.
 * 
 * If you need to:
 * - Change Firestore to another DB → Change ONLY this file
 * - Add a new data field → Change ONLY this file
 * - Fix a data bug → Change ONLY this file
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
  Timestamp,
  limit,
  orderBy,
} from 'firebase/firestore';
import { 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { db, auth } from '../config/firebase';

// ============================================================================
// 🔐 AUTHENTICATION FUNCTIONS
// ============================================================================

export const authService = {
  // Login existing employee
  login: async (email, password) => {
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      return result.user;
    } catch (error) {
      throw new Error(error.message);
    }
  },

  // Signup (admin creates employee)
  signup: async (email, password, displayName) => {
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(result.user, { displayName });
      return result.user;
    } catch (error) {
      throw new Error(error.message);
    }
  },

  // Logout
  logout: async () => {
    try {
      await signOut(auth);
    } catch (error) {
      throw new Error(error.message);
    }
  },

  // Password reset
  resetPassword: async (email) => {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (error) {
      throw new Error(error.message);
    }
  },

  // Get current user
  getCurrentUser: () => auth.currentUser,
};

// ============================================================================
// 👤 USER FUNCTIONS
// ============================================================================

export const userService = {
  // Create user profile (admin creates new employee)
  createEmployee: async (uid, userData) => {
    try {
      const userDoc = {
        uid,
        email: userData.email,
        name: userData.name,
        phone: userData.phone || '',
        department: userData.department || '',
        joinDate: Timestamp.fromDate(new Date(userData.joinDate)),
        role: userData.role || 'employee', // 'employee' or 'admin'
        leavePolicy: {
          totalDaysPerYear: userData.leavePolicy?.totalDaysPerYear || 12,
          financialYearStart: userData.leavePolicy?.financialYearStart || '2026-04-01',
          financialYearEnd: userData.leavePolicy?.financialYearEnd || '2027-03-31',
        },
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'users', uid), userDoc);
      return userDoc;
    } catch (error) {
      throw new Error(`Error creating employee: ${error.message}`);
    }
  },

  // Get user profile
  getUserProfile: async (uid) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (!userDoc.exists()) {
        throw new Error('User not found');
      }
      return { id: userDoc.id, ...userDoc.data() };
    } catch (error) {
      throw new Error(`Error fetching user: ${error.message}`);
    }
  },

  // Get all employees (admin only)
  getAllEmployees: async () => {
    try {
      const q = query(collection(db, 'users'), where('isActive', '==', true));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      throw new Error(`Error fetching employees: ${error.message}`);
    }
  },

  // Update user profile
  updateUserProfile: async (uid, updates) => {
    try {
      await updateDoc(doc(db, 'users', uid), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      throw new Error(`Error updating user: ${error.message}`);
    }
  },

  // Deactivate employee
  deactivateEmployee: async (uid) => {
    try {
      await updateDoc(doc(db, 'users', uid), {
        isActive: false,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      throw new Error(`Error deactivating employee: ${error.message}`);
    }
  },
};

// ============================================================================
// 📅 ATTENDANCE FUNCTIONS
// ============================================================================

export const attendanceService = {
  // Check-in
  checkIn: async (userId, email, location) => {
    try {
      // Check if already checked in today
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrowStart = new Date(today);
      tomorrowStart.setDate(tomorrowStart.getDate() + 1);

      const q = query(
        collection(db, 'attendance'),
        where('userId', '==', userId),
        where('date', '>=', Timestamp.fromDate(today)),
        where('date', '<', Timestamp.fromDate(tomorrowStart))
      );

      const snapshot = await getDocs(q);
      if (snapshot.docs.length > 0) {
        throw new Error('Already checked in today. You can only check in once per day.');
      }

      // Create check-in record
      const attendanceData = {
        userId,
        email,
        date: Timestamp.fromDate(new Date(today)),
        checkInTime: serverTimestamp(),
        checkInLocation: location || { latitude: null, longitude: null, address: 'Not available' },
        checkOutTime: null,
        checkOutLocation: null,
        workingHours: 0,
        remarks: '',
        status: 'present',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'attendance'), attendanceData);
      
      // Log to audit
      await auditService.log(userId, 'check_in', 'attendance', `Check-in on ${today.toDateString()}`);
      
      return { id: docRef.id, ...attendanceData };
    } catch (error) {
      throw new Error(`Check-in failed: ${error.message}`);
    }
  },

  // Check-out
  checkOut: async (userId, email, location, breaks = [], totalBreakTime = 0) => {
    try {
      // SIMPLIFIED: Query only by userId - get most recent active record
      const q = query(
        collection(db, 'attendance'),
        where('userId', '==', userId),
        limit(1)
      );

      const snapshot = await getDocs(q);
      if (snapshot.docs.length === 0) {
        throw new Error('No check-in record found. Please check in first.');
      }

      const attendanceDoc = snapshot.docs[0];
      const attendanceData = attendanceDoc.data();

      if (attendanceData.checkOutTime) {
        throw new Error('Already checked out today.');
      }

      // Calculate working hours (excluding breaks)
      const checkInTime = attendanceData.checkInTime.toDate();
      const checkOutTime = new Date();
      const totalHours = (checkOutTime - checkInTime) / (1000 * 60 * 60);
      const actualWorkingHours = totalHours - totalBreakTime;

      // Update record with break data
      await updateDoc(doc(db, 'attendance', attendanceDoc.id), {
        checkOutTime: serverTimestamp(),
        checkOutLocation: location || { latitude: null, longitude: null, address: 'Not available' },
        breaks: breaks,
        totalBreakTime: totalBreakTime,
        workingHours: parseFloat(actualWorkingHours.toFixed(2)),
        status: actualWorkingHours >= 4 ? 'present' : 'half-day',
        updatedAt: serverTimestamp(),
      });

      // Log to audit
      await auditService.log(userId, 'check_out', 'attendance', `Check-out completed`);
      
      return { id: attendanceDoc.id, ...attendanceData };
    } catch (error) {
      throw new Error(`Check-out failed: ${error.message}`);
    }
  },

  // Get attendance for a specific date
  getAttendanceByDate: async (userId, date) => {
    try {
      const q = query(
        collection(db, 'attendance'),
        where('userId', '==', userId),
        orderBy('checkInTime', 'desc'),
        limit(1)
      );

      const snapshot = await getDocs(q);
      
      if (snapshot.docs.length === 0) {
        return null;
      }

      const record = { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
      
      // Check if record is from today
      const recordDate = record.checkInTime.toDate ? record.checkInTime.toDate() : new Date(record.checkInTime);
      const today = new Date(date);
      
      if (recordDate.toDateString() === today.toDateString()) {
        return record;
      }
      
      return null;
    } catch (error) {
      console.error('Error fetching attendance:', error);
      return null;
    }
  },

  // Get attendance history for employee
  getAttendanceHistory: async (userId, startDate, endDate) => {
    try {
      const q = query(
        collection(db, 'attendance'),
        where('userId', '==', userId),
        where('date', '>=', Timestamp.fromDate(startDate)),
        where('date', '<=', Timestamp.fromDate(endDate)),
        orderBy('date', 'desc')
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      throw new Error(`Error fetching attendance history: ${error.message}`);
    }
  },

  // Get all attendance (admin)
  getAllAttendance: async (startDate, endDate) => {
    try {
      const q = query(
        collection(db, 'attendance'),
        where('date', '>=', Timestamp.fromDate(startDate)),
        where('date', '<=', Timestamp.fromDate(endDate)),
        orderBy('date', 'desc')
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      throw new Error(`Error fetching all attendance: ${error.message}`);
    }
  },

  // Manual correction (admin only)
  correctAttendance: async (attendanceId, updates, adminId, reason) => {
    try {
      const oldData = (await getDoc(doc(db, 'attendance', attendanceId))).data();
      
      await updateDoc(doc(db, 'attendance', attendanceId), {
        ...updates,
        updatedAt: serverTimestamp(),
      });

      // Log to audit
      await auditService.log(
        adminId,
        'attendance_corrected',
        'attendance',
        `Corrected attendance: ${reason}`,
        oldData,
        updates
      );
    } catch (error) {
      throw new Error(`Error correcting attendance: ${error.message}`);
    }
  },
};

// ============================================================================
// 🏖️ LEAVE FUNCTIONS
// ============================================================================

export const leaveService = {
  // Apply for leave
  applyLeave: async (userId, email, leaveData) => {
    try {
      const leave = {
        userId,
        email,
        leaveType: leaveData.leaveType, // 'paid', 'unpaid', 'sick', 'optional'
        startDate: Timestamp.fromDate(new Date(leaveData.startDate)),
        endDate: Timestamp.fromDate(new Date(leaveData.endDate)),
        numberOfDays: leaveData.numberOfDays,
        reason: leaveData.reason,
        remarks: leaveData.remarks || '',
        status: 'pending', // 'pending', 'approved', 'rejected'
        approvedBy: null,
        approvedAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'leaves'), leave);
      
      // Log to audit
      await auditService.log(userId, 'leave_applied', 'leaves', `Applied for ${leaveData.numberOfDays} days leave`);
      
      return { id: docRef.id, ...leave };
    } catch (error) {
      throw new Error(`Error applying leave: ${error.message}`);
    }
  },

  // Approve leave (admin only)
  approveLeave: async (leaveId, adminId, adminEmail) => {
    try {
      await updateDoc(doc(db, 'leaves', leaveId), {
        status: 'approved',
        approvedBy: adminEmail,
        approvedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Update leave balance
      const leaveDoc = await getDoc(doc(db, 'leaves', leaveId));
      const leaveData = leaveDoc.data();
      await leaveService.updateLeaveBalance(leaveData.userId, leaveData.numberOfDays);

      // Log to audit
      await auditService.log(adminId, 'leave_approved', 'leaves', `Approved leave: ${leaveId}`);
    } catch (error) {
      throw new Error(`Error approving leave: ${error.message}`);
    }
  },

  // Reject leave (admin only)
  rejectLeave: async (leaveId, adminId) => {
    try {
      await updateDoc(doc(db, 'leaves', leaveId), {
        status: 'rejected',
        updatedAt: serverTimestamp(),
      });

      // Log to audit
      await auditService.log(adminId, 'leave_rejected', 'leaves', `Rejected leave: ${leaveId}`);
    } catch (error) {
      throw new Error(`Error rejecting leave: ${error.message}`);
    }
  },

  // Get leaves for employee
  getEmployeeLeaves: async (userId, status = null) => {
    try {
      let q;
      if (status) {
        q = query(
          collection(db, 'leaves'),
          where('userId', '==', userId),
          where('status', '==', status),
          orderBy('createdAt', 'desc')
        );
      } else {
        q = query(
          collection(db, 'leaves'),
          where('userId', '==', userId),
          orderBy('createdAt', 'desc')
        );
      }

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      throw new Error(`Error fetching leaves: ${error.message}`);
    }
  },

  // Get all pending leaves (admin)
  getPendingLeaves: async () => {
    try {
      const q = query(
        collection(db, 'leaves'),
        where('status', '==', 'pending'),
        orderBy('createdAt', 'desc')
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      throw new Error(`Error fetching pending leaves: ${error.message}`);
    }
  },

  // Update leave balance (internal function)
  updateLeaveBalance: async (userId, daysUsed) => {
    try {
      const currentYear = new Date().getFullYear();
      const financialYear = `${currentYear}-${currentYear + 1}`;

      const q = query(
        collection(db, 'leaveBalances'),
        where('userId', '==', userId),
        where('financialYear', '==', financialYear)
      );

      const snapshot = await getDocs(q);
      if (snapshot.docs.length > 0) {
        const balanceDoc = snapshot.docs[0];
        const oldData = balanceDoc.data();
        const newBalance = oldData.balanceDays - daysUsed;

        await updateDoc(doc(db, 'leaveBalances', balanceDoc.id), {
          usedDays: oldData.usedDays + daysUsed,
          balanceDays: newBalance,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      console.error('Error updating leave balance:', error.message);
    }
  },
};

// ============================================================================
// ⚙️ ADMIN SETTINGS
// ============================================================================

export const settingsService = {
  // Get admin settings
  getSettings: async () => {
    try {
      const q = query(collection(db, 'adminSettings'));
      const snapshot = await getDocs(q);
      return snapshot.docs.length > 0 ? { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } : null;
    } catch (error) {
      throw new Error(`Error fetching settings: ${error.message}`);
    }
  },

  // Update admin settings (admin only)
  updateSettings: async (adminId, updates) => {
    try {
      const q = query(collection(db, 'adminSettings'));
      const snapshot = await getDocs(q);

      if (snapshot.docs.length > 0) {
        await updateDoc(doc(db, 'adminSettings', snapshot.docs[0].id), {
          ...updates,
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, 'adminSettings'), {
          ...updates,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // Log to audit
      await auditService.log(adminId, 'settings_updated', 'settings', 'Updated admin settings');
    } catch (error) {
      throw new Error(`Error updating settings: ${error.message}`);
    }
  },
};

// ============================================================================
// 📝 REMARKS/COMMENTS
// ============================================================================

export const remarksService = {
  // Create remark for missed attendance
  createRemark: async (userId, email, remarkData) => {
    try {
      const remark = {
        userId,
        email,
        date: Timestamp.fromDate(new Date(remarkData.date)),
        type: remarkData.type, // 'forgot_checkin', 'forgot_checkout', 'other'
        message: remarkData.message,
        adminReply: '',
        status: 'pending', // 'pending', 'resolved'
        createdAt: serverTimestamp(),
        resolvedAt: null,
      };

      const docRef = await addDoc(collection(db, 'remarks'), remark);
      
      // Log to audit
      await auditService.log(userId, 'remark_created', 'remarks', `Created remark: ${remarkData.type}`);
      
      return { id: docRef.id, ...remark };
    } catch (error) {
      throw new Error(`Error creating remark: ${error.message}`);
    }
  },

  // Get remarks for employee
  getEmployeeRemarks: async (userId) => {
    try {
      const q = query(
        collection(db, 'remarks'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      throw new Error(`Error fetching remarks: ${error.message}`);
    }
  },

  // Get all pending remarks (admin)
  getPendingRemarks: async () => {
    try {
      const q = query(
        collection(db, 'remarks'),
        where('status', '==', 'pending'),
        orderBy('createdAt', 'desc')
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      throw new Error(`Error fetching pending remarks: ${error.message}`);
    }
  },

  // Reply to remark (admin only)
  replyToRemark: async (remarkId, adminId, reply) => {
    try {
      await updateDoc(doc(db, 'remarks', remarkId), {
        adminReply: reply,
        status: 'resolved',
        resolvedAt: serverTimestamp(),
      });

      // Log to audit
      await auditService.log(adminId, 'remark_resolved', 'remarks', `Resolved remark: ${remarkId}`);
    } catch (error) {
      throw new Error(`Error replying to remark: ${error.message}`);
    }
  },
};

// ============================================================================
// 📊 AUDIT LOGGING
// ============================================================================

export const auditService = {
  // Log action
  log: async (userId, action, module, description, changesBefore = null, changesAfter = null) => {
    try {
      const auditLog = {
        userId,
        action,
        module,
        description,
        changes: {
          before: changesBefore || null,
          after: changesAfter || null,
        },
        timestamp: serverTimestamp(),
        status: 'success',
      };

      await addDoc(collection(db, 'auditLogs'), auditLog);
    } catch (error) {
      console.error('Error creating audit log:', error.message);
    }
  },

  // Get audit logs (admin only)
  getLogs: async (limit = 100) => {
    try {
      const q = query(
        collection(db, 'auditLogs'),
        orderBy('timestamp', 'desc'),
        limit(limit)
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      throw new Error(`Error fetching audit logs: ${error.message}`);
    }
  },
};

export default {
  authService,
  userService,
  attendanceService,
  leaveService,
  settingsService,
  remarksService,
  auditService,
};
