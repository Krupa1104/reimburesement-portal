import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/navbar';
import Sidebar from '../components/sidebar';
import FinanceTopbar from './FinanceTopbar';

const FinanceLayout = () => {
  const location = useLocation();

  const showTopbar = location.pathname.startsWith("/financedash") &&
                     !location.pathname.includes("profile");

  return (
    <div className="app">
      <Navbar />
      <div className="main-layout">
        <Sidebar role="finance" />
        <div className="content">
          {showTopbar && <FinanceTopbar />}
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default FinanceLayout;
