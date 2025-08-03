import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FaUser, FaHome } from 'react-icons/fa';
import './sidebar.css';

const Sidebar = ({ role }) => {
  const location = useLocation();

  return (
    <aside className="icon-sidebar">
      {role === "employee" && (
        <>
          <Link to="/employee" className={location.pathname === "/employee" ? "active" : ""}>
            <FaHome size={24} title="Dashboard" /></Link>
          <Link to="/employee/profile" className={location.pathname === "/employee/profile" ? "active" : ""}>
            <FaUser size={24} title="Profile" /></Link>
        </>
      )}
      {role === "manager" && (
        <>
          <Link to="/managerdash" className={location.pathname === "/managerdash" ? "active" : ""}>
            <FaHome size={24} title="Dashboard" /></Link>
          
          <Link to="/managerdash/profile" className={location.pathname === "/managerdash/profile" ? "active" : ""}>
            <FaUser size={24} title="Profile" /></Link>
          
        </>
      )}
      {role === "finance" && (
        <>
          <Link to="/financedash" className={location.pathname === "/financedash" ? "active" : ""}>
            <FaHome size={24} title="Dashboard" /></Link>
          
          <Link to="/financedash/profile" className={location.pathname === "/financedash/profile" ? "active" : ""}>
            <FaUser size={24} title="Profile" /></Link>
          
        </>
      )}
    </aside>
  );
};
export default Sidebar;
