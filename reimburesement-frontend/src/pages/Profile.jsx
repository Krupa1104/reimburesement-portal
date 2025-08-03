import React, { useState } from 'react';
import './profile.css';
import axios from 'axios';

const Profile = () => {
  const email = localStorage.getItem("userEmail") || "Not logged in";
  const role = localStorage.getItem("role") || "employee";
  const userId = email?.split('@')[0] || "Unknown";

  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [profileImage, setProfileImage] = useState(null);

  const handleImageChange = (e) => {
    setProfileImage(URL.createObjectURL(e.target.files[0]));
  };

  const handlePasswordChange = async () => {
    try {
      const res = await axios.put('http://localhost:5000/api/auth/change-password', {
        email,
        oldPassword: password,
        newPassword
      });

      setMessage(res.data.message);
      setPassword('');
      setNewPassword('');
    } catch (err) {
      setMessage('Failed to change password');
    }
  };

  return (
    <div className="profile-wrapper">
      <div className="profile-card">
        <h2>{role === 'manager' ? 'Manager Profile' : 'User Profile'}</h2>
        
        {profileImage && (
          <img src={profileImage} alt="Profile" className="profile-image" />
        )}
        <input type="file" onChange={handleImageChange} />

        <p><strong>User ID:</strong> {userId}</p>
        <p><strong>Email:</strong> {email}</p>
        <p><strong>Role:</strong> {role}</p>

        <hr />

        <h3>Change Password</h3>
        <input
          type="password"
          placeholder="Current password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <input
          type="password"
          placeholder="New password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
        <button onClick={handlePasswordChange}>Update Password</button>

        {message && <p className="message">{message}</p>}
      </div>
    </div>
  );
};

export default Profile;
