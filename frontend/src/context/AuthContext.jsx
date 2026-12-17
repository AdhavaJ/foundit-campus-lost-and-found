import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('foundit-user')); } catch { return null; } });
  const [checking, setChecking] = useState(Boolean(localStorage.getItem('foundit-token')));
  useEffect(() => {
    if (!localStorage.getItem('foundit-token')) { setChecking(false); return; }
    api.get('/auth/me').then(({ data }) => { setUser(data.user); localStorage.setItem('foundit-user', JSON.stringify(data.user)); }).catch(() => { localStorage.removeItem('foundit-token'); localStorage.removeItem('foundit-user'); setUser(null); }).finally(() => setChecking(false));
  }, []);
  const accept = (data) => { localStorage.setItem('foundit-token', data.token); localStorage.setItem('foundit-user', JSON.stringify(data.user)); setUser(data.user); };
  const logout = () => { localStorage.removeItem('foundit-token'); localStorage.removeItem('foundit-user'); setUser(null); };
  return <AuthContext.Provider value={{ user, checking, accept, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
