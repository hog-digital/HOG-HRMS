import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { getFirestore, collection, query, where, getDocs, doc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ✅ AUTHENTICATION SERVICES
export const authService = {
  async register(email, password) {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      return userCredential.user;
    } catch (error) {
      throw new Error(error.message);
    }
  },

  async login(email, password) {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return userCredential.user;
    } catch (error) {
      throw new Error(error.message);
    }
  },

  async logout() {
    try {
      await signOut(auth);
    } catch (error) {
      throw new Error(error.message);
    }
  },

  getCurrentUser() {
    return auth.currentUser;
  },
};

// ✅ USER SERVICES
export const userService = {
  async createUserProfile(userId, userData) {
    try {
      await setDoc(doc(db, 'users', userId), {
        ...userData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      throw new Error(error.message);
    }
  },

  async getUserProfile(userId) {
    try {
      const docSnap = await getDocs(query(collection(db, 'users'), where('uid', '==', userId)));
      if (!docSnap.empty) {
        return docSnap.docs[0].data();
      }
      return null;
    } catch (error) {
      throw new Error(error.message);
    }
  },

  async getUserByEmail(email) {
    try {
      const q = query(collection(db, 'users'), where('email', '==', email));
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        return querySnapshot.docs[0].data();
      }
      return null;
    } catch (error) {
      throw new Error(error.message);
    }
  },
};

// ✅ ATTENDANCE SERVICES
export const attendanceService = {
  async checkIn(userId, checkInData) {
    try {
      const attendanceRef = doc(db, 'attendance', userId);
      await setDoc(attendanceRef, {
        userId,
        checkInTime: checkInData.checkInTime,
        checkInLocation: checkInData.checkInLocation,
        date: new Date().toLocaleDateString(),
        status: 'checked-in',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      throw new Error(error.message);
    }
  },

  async getAttendanceByDate(userId, date) {
    try {
      const q = query(
        collection(db, 'attendance'),
        where('userId', '==', userId),
        where('date', '==', date)
      );
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        return querySnapshot.docs[0].data();
      }
      return null;
    } catch (error) {
      throw new Error(error.message);
    }
  },

  async getAllAttendance(userId) {
    try {
      const q = query(collection(db, 'attendance'), where('userId', '==', userId));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => doc.data());
    } catch (error) {
      throw new Error(error.message);
    }
  },

  async updateAttendance(userId, updates) {
    try {
      const attendanceRef = doc(db, 'attendance', userId);
      await updateDoc(attendanceRef, {
        ...updates,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      throw new Error(error.message);
    }
  },
};

// ✅ EXPORT DEFAULT
const firebaseService = {
  authService,
  userService,
  attendanceService,
  auth,
  db,
};

export default firebaseService;