import React, { createContext, useState, useEffect } from 'react';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [userProfile, setUserProfile] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log('=== AUTH CONTEXT DEBUG ===');
      console.log('User logged in:', user?.email);
      console.log('User UID:', user?.uid);
      
      if (user) {
        try {
          console.log('Attempting to fetch Firestore document...');
          console.log('Collection: users');
          console.log('Document ID:', user.uid);
          
          const userDocRef = doc(db, 'users', user.uid);
          console.log('Document reference created:', userDocRef);
          
          const userDocSnap = await getDoc(userDocRef);
          console.log('Document snapshot received');
          console.log('Document exists:', userDocSnap.exists());
          
          if (userDocSnap.exists()) {
            const data = userDocSnap.data();
            console.log('Document data:', data);
            console.log('Name field:', data.name);
            
            const profileData = {
              uid: user.uid,
              email: user.email,
              ...data,
            };
            console.log('Setting profile to:', profileData);
            setUserProfile(profileData);
          } else {
            console.warn('DOCUMENT NOT FOUND in Firestore!');
            console.warn('Checked UID:', user.uid);
            setUserProfile({
              uid: user.uid,
              email: user.email,
              name: 'User',
              role: 'employee',
            });
          }
          setIsAuthenticated(true);
        } catch (error) {
          console.error('ERROR fetching document:', error);
          console.error('Error message:', error.message);
          console.error('Error code:', error.code);
          setUserProfile({ uid: user.uid, email: user.email, name: 'User' });
          setIsAuthenticated(true);
        }
      } else {
        console.log('No user logged in');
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