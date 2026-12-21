import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api.get('/auth/me').then(r => setUser(r.data.user)).catch(() => setUser(null)).finally(() => setLoading(false)); }, []);
  const login = async credentials => { const { data } = await api.post('/auth/login', credentials); setUser(data.user); return data.user; };
  const register = async values => { const { data } = await api.post('/auth/register', values); setUser(data.user); return data.user; };
  const logout = async () => { try { await api.post('/auth/logout'); } finally { setUser(null); } };
  return <AuthContext.Provider value={{ user, loading, login, register, logout, setUser, refresh: async () => { const { data } = await api.get('/auth/me'); setUser(data.user); } }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
