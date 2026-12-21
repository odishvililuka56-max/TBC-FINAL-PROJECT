import axios from 'axios';
const baseURL = import.meta.env.VITE_API_URL || '/api';
const api = axios.create({ baseURL, withCredentials: true, headers: { 'Content-Type': 'application/json' } });
api.interceptors.response.use(r => r, error => {
  const message = error.response?.data?.message || (error.code === 'ERR_NETWORK' ? 'სერვერთან კავშირი ვერ ხერხდება. შეამოწმეთ Backend.' : 'მოთხოვნა ვერ შესრულდა.');
  return Promise.reject(Object.assign(error, { userMessage: message }));
});
export default api;
