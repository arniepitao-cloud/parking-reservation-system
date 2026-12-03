import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Auth from './pages/Auth';
import { AdminHome,AdminSlots,AdminReservations,AdminUsers } from './pages/Admin';
import { CustomerHome,MyReservations } from './pages/Customer';
import { useAuth } from './store/authStore';
function Protected({children,role}){const {user,token}=useAuth();if(!token||!user)return <Navigate to="/login" replace/>;if(role&&user.role!==role)return <Navigate to={user.role==='admin'?'/admin':'/customer'} replace/>;return children;}
function HomeRedirect(){const {user,token}=useAuth();return <Navigate to={token&&user?(user.role==='admin'?'/admin':'/customer'):'/login'} replace/>;}
export default function App(){const refresh=useAuth(s=>s.refresh);useEffect(()=>{if(localStorage.getItem('parkwise-token'))refresh();},[refresh]);return <Routes><Route path="/" element={<HomeRedirect/>}/><Route path="/login" element={<Auth mode="login"/>}/><Route path="/register" element={<Auth mode="register"/>}/><Route element={<Protected><Layout/></Protected>}><Route path="/customer" element={<Protected role="customer"><CustomerHome/></Protected>}/><Route path="/customer/reservations" element={<Protected role="customer"><MyReservations/></Protected>}/><Route path="/admin" element={<Protected role="admin"><AdminHome/></Protected>}/><Route path="/admin/slots" element={<Protected role="admin"><AdminSlots/></Protected>}/><Route path="/admin/reservations" element={<Protected role="admin"><AdminReservations/></Protected>}/><Route path="/admin/users" element={<Protected role="admin"><AdminUsers/></Protected>}/></Route><Route path="*" element={<HomeRedirect/>}/></Routes>}
