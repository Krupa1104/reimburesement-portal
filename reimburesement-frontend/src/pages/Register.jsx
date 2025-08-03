
import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './Register.css';

function Register() {
  const [form, setForm] = useState({
    role: '',
    email: '',
    department: '',
    password: ''
  });

  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const validatePassword = (password) =>
    /[A-Z]/.test(password) && /\d/.test(password) && /[^A-Za-z0-9]/.test(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validatePassword(form.password)) {
      setMessage('Password must include uppercase, digit, and special character.');
      return;
    }

    try {
      const res = await axios.post('http://localhost:5000/api/auth/register', form);
      setMessage(res.data.message);
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setMessage(err.response?.data?.message || 'Registration failed.');
    }
  };

  return (
    <div className="register-container">
      <form className="register-box" onSubmit={handleSubmit}>
        <h2>Register</h2>

        <select name="role" onChange={handleChange} required>
          <option value="">Select Role</option>
          <option value="employee">Employee</option>
          <option value="manager">Manager</option>
          <option value="finance">Finance</option>
          <option value="admin">Admin</option>
        </select>

        <input type="email" name="email" placeholder="Email" onChange={handleChange} required />

        <select name="department" onChange={handleChange} required>
          <option value="">Select Department</option>
          <option value="Technical">Technical</option>
          <option value="Accounts">Accounts</option>
          <option value="Finance">Finance</option>
          <option value="SAP">SAP</option>
        </select>

        <input type="password" name="password" placeholder="Password" onChange={handleChange} required />

        <button type="submit">Register</button>
        <p className="message">{message}</p>
      </form>
    </div>
  );
}

export default Register;
