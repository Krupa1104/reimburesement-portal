import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import './financedash.css';
import NotificationBell from './NotificationBell';

const FinanceTopbar = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const statusType = searchParams.get('type') || 'Approved';

  return (
    <div className="finance-topbar">
      <div className="topbar-buttons">
        <button
          className={statusType === 'Pending' ? 'active' : ''}
          onClick={() => navigate('/financedash?type=Pending')}
        >
          Pending Claims
        </button>
        <button
          className={statusType === 'Paid' ? 'active' : ''}
          onClick={() => navigate('/financedash?type=Paid')}
        >
          Paid Claims
        </button>
        <button
          className={statusType === 'Rejected' ? 'active' : ''}
          onClick={() => navigate('/financedash?type=Rejected')}
        >
          Rejected Claims
        </button>
      </div>

      <div className="topbar-bell">
        <NotificationBell role="FINANCE" email="finance1@edcs.com" />
      </div>
    </div>
  );
};

export default FinanceTopbar;
