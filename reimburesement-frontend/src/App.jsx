import React from 'react';
import { Routes, Route } from 'react-router-dom';
import SubmitClaim from './pages/submitclaim';
import ClaimHistory from './pages/claimhistory';
import EmployeeLayout from './pages/EmployeeLayout';
import ManagerLayout from './pages/ManagerLayout';
import FinanceLayout from './pages/FinanceLayout';
import ManagerDashboard from './pages/managerdash';
import FinanceDashboard from './pages/financedash';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import './App.css';
import ClaimAnalyticsDashboard from './pages/ClaimAnalyticsDashboard';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
function App() {
  return (
    <div>
      
      <Routes>
        
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        
        <Route path="/employee" element={<EmployeeLayout />}>
          <Route index element={<h3>Welcome Employee! Pick an option from the sidebar.</h3>} />
          <Route path="submit" element={<SubmitClaim />} />
          <Route path="history" element={<ClaimHistory />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        
        <Route path="/managerdash" element={<ManagerLayout />}>
          <Route index element={<ManagerDashboard />} />
          <Route path="submit" element={<SubmitClaim />} />
          <Route path="history" element={<ClaimHistory />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        
        <Route path="/financedash" element={<FinanceLayout />}>
          <Route index element={<FinanceDashboard />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        
        <Route path="/admindash" element={<AdminDashboard />} />
         
         <Route path="/admin/status" element={<ClaimAnalyticsDashboard excludeEmail={localStorage.getItem('userEmail') || ''} />} />
       
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

      </Routes>
    </div>
  );
}

export default App;