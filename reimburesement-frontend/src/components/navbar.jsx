import React from 'react';
import './navbar.css';
import { useNavigate } from 'react-router-dom';

const Navbar = () => {
  const navigate = useNavigate();
  const role = localStorage.getItem("role"); 
  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };
  const handleAdminStatus = () => {
    navigate("/admin/status");
  };

  return (
    <nav className="navbar">
      <h1 className="navbar-title">Reimbursement Portal</h1>
      {role === "admin" && (
        <button className="status-button" onClick={handleAdminStatus}>
          📊 View Status
        </button>
      )}
      <button className="logout-button" onClick={handleLogout}>
        Logout
      </button>
    </nav>
  );
};
export default Navbar;
