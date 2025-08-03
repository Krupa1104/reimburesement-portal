
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import './employeedash.css';
import NotificationBell from './NotificationBell'; 

const EmployeeTopbar = () => {
  const location = useLocation();
  const email = localStorage.getItem("userEmail") || "";

  if (location.pathname === '/employee/profile') return null;

  return (
    
    
    <div className="employee-dash-wrapper">
      <div className="employee-topbar">
        <Link to="/employee/submit">Submit Claim</Link>
        <Link to="/employee/history">Claim History</Link>

        <div style={{ marginLeft: 'auto' }}>
          <NotificationBell role="EMPLOYEE" email={email} /> 
        </div>
      </div>
    </div>
    
  );
};

export default EmployeeTopbar;
