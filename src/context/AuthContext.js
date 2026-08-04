import React, { createContext, useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [userProfile, setUserProfile] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDocRef = doc(db, 'users', user.uid);
          const userDocSnap = await getDoc(userDocRef);
          
          if (userDocSnap.exists()) {
            setUserProfile({
              uid: user.uid,
              email: user.email,
              ...userDocSnap.data(),
            });
          } else {
            setUserProfile({
              uid: user.uid,
              email: user.email,
              name: 'User',
              role: 'employee',
            });
          }
          setIsAuthenticated(true);
        } catch (error) {
          console.error('Error loading user profile:', error);
          setUserProfile({ uid: user.uid, email: user.email, name: 'User' });
          setIsAuthenticated(true);
        }
      } else {
        setUserProfile(null);
        setIsAuthenticated(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ userProfile, isAuthenticated, loading }}>
      {children}
    </AuthContext.Provider>
  );
}