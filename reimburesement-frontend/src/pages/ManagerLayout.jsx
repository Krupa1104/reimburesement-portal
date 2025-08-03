import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/navbar';
import Sidebar from '../components/sidebar';
import ManagerTopbar from './ManagerTopbar';

const ManagerLayout = () => {
  const location = useLocation();
  const showTopbar = location.pathname.startsWith("/managerdash") &&
                     !location.pathname.includes("profile");

  return (
    <div className="app">
      <Navbar />
      <div className="main-layout">
        <Sidebar role="manager" />
        <div className="content">
          {showTopbar && <ManagerTopbar />} 
          <Outlet />
        </div>
      </div>
    </div>
  );
};
export default ManagerLayout;
