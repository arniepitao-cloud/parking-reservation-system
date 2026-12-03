import { create } from 'zustand';
import api from '../api';
export const useAuth = create((set) => ({
  user: JSON.parse(localStorage.getItem('parkwise-user') || 'null'),
  token: localStorage.getItem('parkwise-token'),
  setSession: ({ user, token }) => { localStorage.setItem('parkwise-token', token); localStorage.setItem('parkwise-user', JSON.stringify(user)); set({ user, token }); },
  logout: () => { localStorage.removeItem('parkwise-token'); localStorage.removeItem('parkwise-user'); set({ user: null, token: null }); },
  refresh: async () => { try { const { data } = await api.get('/auth/me'); set({ user: data.user }); localStorage.setItem('parkwise-user', JSON.stringify(data.user)); } catch { localStorage.removeItem('parkwise-token'); localStorage.removeItem('parkwise-user'); set({ user: null, token: null }); } }
}));
