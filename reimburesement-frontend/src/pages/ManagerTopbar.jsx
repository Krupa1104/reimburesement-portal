
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import './managerdash.css';
import NotificationBell from './NotificationBell'; 

const ManagerTopbar = () => {
  const location = useLocation();
  const email = localStorage.getItem("userEmail") || "";

  if (location.pathname === '/managerdash/profile') return null;

  return (
    <div className="employee-dash-wrapper">
      <div className="employee-topbar">
        <Link to="/managerdash/submit">Submit Claim</Link>
        <Link to="/managerdash/history">Claim History</Link>

        <div style={{ marginLeft: 'auto' }}>
          <NotificationBell role="MANAGER" email={email} /> 
        </div>
      </div>
    </div>
  );
};

export default ManagerTopbar;
