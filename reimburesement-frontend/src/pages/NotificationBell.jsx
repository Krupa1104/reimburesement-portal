import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Bell } from 'lucide-react';
import './NotificationBell.css';

const NotificationBell = ({ role, email }) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/notifications`, {
        params: { role, email }
      });
      setNotifications(res.data);
      const unread = res.data.filter((n) => !n.read);
      setUnreadCount(unread.length);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  const markNotificationsAsRead = async () => {
    try {
      await axios.put(`http://localhost:5000/api/notifications/mark-read`, { role, email });
    } catch (err) {
      console.error('Error marking notifications as read:', err);
    }
  };

  const handleBellClick = async () => {
    const willOpen = !dropdownOpen;
    setDropdownOpen(willOpen);
    if (willOpen && unreadCount > 0) {
      await markNotificationsAsRead();
      setUnreadCount(0);
    }
  };

  const handleOutsideClick = (e) => {
    if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
      setDropdownOpen(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [role, email]);

  useEffect(() => {
    if (dropdownOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    } else {
      document.removeEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [dropdownOpen]);

  return (
    <div className="notification-bell-container" ref={dropdownRef}>
      <div className="notification-wrapper" onClick={handleBellClick}>
        <Bell className="bell-icon" />
        {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
      </div>
      {dropdownOpen && (
        <div className="notification-dropdown">
          {notifications.length === 0 ? (
            <div className="no-notifications">No notifications</div>
          ) : (
            notifications.map((notif, index) => (
              <div key={index} className="notification-item">
                <strong>{notif.title}</strong>
                <p>{notif.message}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
