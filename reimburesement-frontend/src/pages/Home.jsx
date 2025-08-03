import React from 'react';
import { Link } from 'react-router-dom';
import './Home.css';

const Home = () => {
  return (
    <div className="home-container">
      <nav className="navbar">
        <h2 className="logo">Reimbursement Claim Portal</h2>
        <div className="nav-links">
          <Link to="/login" className="btn">Login</Link>
          <Link to="/register" className="btn">Signup</Link>
        </div>
      </nav>
      <div className="home-content">
        <img src="/Portal.jpeg" alt="Reimbursement Portal" className="home-image" />

      </div>
    </div>
  );
};

export default Home;
