import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loading } from './States';
export default function ProtectedRoute({children,admin=false}) { const {user,loading}=useAuth(); const location=useLocation(); if(loading)return <Loading text="ანგარიში მოწმდება..."/>; if(!user)return <Navigate to="/login" replace state={{from:location.pathname}}/>; if(admin&&user.role!=='admin')return <Navigate to="/" replace/>; return children; }
