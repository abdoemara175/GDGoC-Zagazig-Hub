import { createContext, useContext, useState } from 'react';
import { loginUser, logoutUser } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem('gdg_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const signIn = async (usernameOrEmail, password) => {
    const profile = await loginUser(usernameOrEmail, password);
    setUser(profile);
    sessionStorage.setItem('gdg_user', JSON.stringify(profile));
    return profile;
  };

  const signOut = async () => {
    await logoutUser();
    setUser(null);
    sessionStorage.removeItem('gdg_user');
  };

  return (
    <AuthContext.Provider value={{ user, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
