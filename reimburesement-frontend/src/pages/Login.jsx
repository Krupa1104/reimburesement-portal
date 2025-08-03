
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Login.css';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      setMsg("Please fill in all fields.");
      return;
    }

    try {
      const res = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem("userId", data.user_id);
        localStorage.setItem("role", data.role);
        localStorage.setItem("userEmail", data.email);

        if (data.role === 'employee') navigate('/employee');
        else if (data.role === 'manager') navigate('/managerdash');
        else if (data.role === 'finance') navigate('/financedash');
        else if (data.role === 'admin') navigate('/admindash');
        else setMsg("Unknown role.");
      } else {
        setMsg(data.message);
      }
    } catch (err) {
      setMsg("Login failed. Try again.");
    }
  };

  return (
    <div className="login-container">
      <form className="login-box" onSubmit={handleLogin}>
        <h2>Login</h2>
        <input type="email" placeholder="Email" onChange={e => setEmail(e.target.value)} required />
        <input type="password" placeholder="Password" onChange={e => setPassword(e.target.value)} required />
        <button type="submit">Login</button>
        <p className="message">{msg}</p>
        <p style={{ textAlign: 'center', marginTop: '10px' }}>
        <a href="/forgot-password" style={{ color: 'blue' }}>Forgot Password?</a>
        </p>
          <p style={{ textAlign: 'center', marginTop: '10px' }}>
          <button type="button" onClick={() => navigate("/")} style={{ background: 'none', border: 'none', color: 'blue', cursor: 'pointer' }}>
            ⬅ Back to Home
          </button>
        </p>
      </form>
    </div>
  );
}

export default Login;
