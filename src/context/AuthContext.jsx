import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, onSnapshot, setDoc, getDocs, collection, limit, query } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../services/firebase';
import { useCollection, setRecord } from '../services/dataStore';
import { isFryeburgSchoolEmail } from '../data/constants';

const AuthContext = createContext();
const DEMO_USER_KEY = 'fa_ffa_demo_uid';

export const IMPERSONATE_PRESETS = [
  { id: 'preset:member', label: 'FFA Member (Student View)', role: 'member', officerPositions: [] },
  { id: 'preset:parent', label: 'Parent / Guardian (Parent Hub)', role: 'parent', officerPositions: [] },
  { id: 'preset:president', label: 'Officer — President', role: 'officer', officerPositions: ['president'] },
  { id: 'preset:vice_president', label: 'Officer — Vice President', role: 'officer', officerPositions: ['vice_president'] },
  { id: 'preset:secretary', label: 'Officer — Secretary', role: 'officer', officerPositions: ['secretary'] },
  { id: 'preset:treasurer', label: 'Officer — Treasurer', role: 'officer', officerPositions: ['treasurer'] },
  { id: 'preset:reporter', label: 'Officer — Reporter', role: 'officer', officerPositions: ['reporter'] },
  { id: 'preset:sentinel', label: 'Officer — Sentinel', role: 'officer', officerPositions: ['sentinel'] },
  { id: 'preset:dual-sec-treas', label: 'Dual Officer — Secretary & Treasurer', role: 'officer', officerPositions: ['secretary', 'treasurer'] },
];

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const { data: allUsers } = useCollection('users');
  const [user, setUser] = useState(null);
  const [actualProfile, setActualProfile] = useState(null);
  const [impersonationId, setImpersonationId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isFirebaseConfigured && auth && db) {
      let unsubProfile = null;
      const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
        if (unsubProfile) {
          unsubProfile();
          unsubProfile = null;
        }
        if (fbUser) {
          setUser(fbUser);
          let attemptedHeal = false;
          unsubProfile = onSnapshot(doc(db, 'users', fbUser.uid), (snap) => {
            if (snap.exists()) {
              attemptedHeal = true;
              setActualProfile({ id: snap.id, ...snap.data() });
            } else if (!attemptedHeal) {
              attemptedHeal = true;
              const cleanEmail = (fbUser.email || '').trim().toLowerCase();
              const autoRole = isFryeburgSchoolEmail(cleanEmail) ? 'member' : 'pending';
              const healedProfile = {
                uid: fbUser.uid,
                name: fbUser.displayName || cleanEmail.split('@')[0] || 'FFA Member',
                email: cleanEmail,
                role: autoRole,
                officerPositions: [],
                linkedStudentIds: [],
                gradYear: '',
                duesPaid: false,
                createdAt: new Date().toISOString(),
              };
              setActualProfile({ id: fbUser.uid, ...healedProfile });
              setDoc(doc(db, 'users', fbUser.uid), healedProfile).catch(() => {});
            } else {
              // Account was removed by an Advisor while signed in
              setActualProfile({
                id: fbUser.uid,
                uid: fbUser.uid,
                name: fbUser.displayName || fbUser.email || 'User',
                email: fbUser.email,
                role: 'declined',
                officerPositions: [],
              });
            }
            setLoading(false);
          });
        } else {
          setUser(null);
          setActualProfile(null);
          setImpersonationId('');
          setLoading(false);
        }
      });

      return () => {
        unsubAuth();
        if (unsubProfile) unsubProfile();
      };
    }

    // Local Demo Mode
    const savedUid = localStorage.getItem(DEMO_USER_KEY);
    if (savedUid && allUsers.length > 0) {
      const found = allUsers.find((u) => u.uid === savedUid || u.id === savedUid);
      if (found) {
        setUser({ uid: found.uid || found.id, email: found.email, displayName: found.name });
        setActualProfile(found);
      }
    }
    setLoading(false);
  }, [allUsers]);

  // Compute effective profile when an Advisor uses "View As" impersonation
  let profile = actualProfile;
  let isImpersonating = false;
  if (actualProfile?.role === 'advisor' && impersonationId) {
    const preset = IMPERSONATE_PRESETS.find((p) => p.id === impersonationId);
    if (preset) {
      profile = {
        ...actualProfile,
        role: preset.role,
        officerPositions: preset.officerPositions,
      };
      isImpersonating = true;
    } else {
      const targetUser = allUsers.find((u) => (u.uid || u.id) === impersonationId);
      if (targetUser) {
        profile = targetUser;
        isImpersonating = true;
      }
    }
  }

  const register = async ({ name, email, password, gradYear = '', phone = '', studentNames = '' }) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanStudentNames = studentNames.trim();

    if (isFirebaseConfigured && auth && db) {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      await updateProfile(cred.user, { displayName: cleanName });

      const initialRole = isFryeburgSchoolEmail(cleanEmail) ? 'member' : 'pending';

      const newProfile = {
        uid: cred.user.uid,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        studentNames: initialRole === 'pending' ? cleanStudentNames : '',
        role: initialRole,
        officerPositions: [],
        linkedStudentIds: [],
        gradYear: initialRole === 'member' ? gradYear : '',
        duesPaid: false,
        createdAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'users', cred.user.uid), newProfile);
      return newProfile;
    }

    const existing = allUsers.find((u) => u.email?.toLowerCase() === cleanEmail);
    if (existing) {
      throw new Error('An account with that email already exists.');
    }
    const uid = `user_${Date.now()}`;
    const initialRole = isFryeburgSchoolEmail(cleanEmail) ? 'member' : 'pending';
    const newProfile = {
      id: uid,
      uid,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      studentNames: initialRole === 'pending' ? cleanStudentNames : '',
      role: initialRole,
      officerPositions: [],
      linkedStudentIds: [],
      gradYear: initialRole === 'member' ? gradYear : '',
      duesPaid: false,
      createdAt: new Date().toISOString(),
    };
    await setRecord('users', uid, newProfile);
    localStorage.setItem(DEMO_USER_KEY, uid);
    setUser({ uid, email: cleanEmail, displayName: cleanName });
    setActualProfile(newProfile);
    return newProfile;
  };

  const login = async (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    if (isFirebaseConfigured && auth) {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      return cred.user;
    }

    const found = allUsers.find((u) => u.email?.toLowerCase() === cleanEmail);
    if (!found) {
      throw new Error('No account found for that email. Try creating an account or picking a demo user.');
    }
    const uid = found.uid || found.id;
    localStorage.setItem(DEMO_USER_KEY, uid);
    setUser({ uid, email: found.email, displayName: found.name });
    setActualProfile(found);
    return found;
  };

  const switchDemoUser = (uid) => {
    if (isFirebaseConfigured) return;
    const found = allUsers.find((u) => u.uid === uid || u.id === uid);
    if (!found) return;
    const id = found.uid || found.id;
    localStorage.setItem(DEMO_USER_KEY, id);
    setUser({ uid: id, email: found.email, displayName: found.name });
    setActualProfile(found);
    setImpersonationId('');
  };

  const resetPassword = async (email) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail) {
      throw new Error('Please enter your email address first.');
    }
    if (isFirebaseConfigured && auth) {
      await sendPasswordResetEmail(auth, cleanEmail);
      return;
    }
    throw new Error('Password reset emails are only available when connected to live Firebase.');
  };

  const logout = async () => {
    setImpersonationId('');
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    } else {
      localStorage.removeItem(DEMO_USER_KEY);
      setUser(null);
      setActualProfile(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        actualProfile,
        loading,
        register,
        login,
        resetPassword,
        logout,
        switchDemoUser,
        impersonationId,
        setImpersonationId,
        isImpersonating,
        canImpersonate: actualProfile?.role === 'advisor',
        isDemoMode: !isFirebaseConfigured,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
