
import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/navbar';
import Sidebar from '../components/sidebar';
import EmployeeTopbar from './EmployeeTopbar';

const EmployeeLayout = () => {
  const location = useLocation();
  const showTopbar = location.pathname.startsWith("/employee") &&
                     !location.pathname.includes("profile");

  return (
    <div className="app">
      <Navbar />
      <div className="main-layout">
        <Sidebar role="employee"/>
        <div className="content">
          {showTopbar && <EmployeeTopbar />}
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default EmployeeLayout;
