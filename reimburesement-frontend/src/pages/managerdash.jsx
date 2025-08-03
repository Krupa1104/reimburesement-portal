
import React, { useEffect, useState } from 'react';
import './submitclaim.css';
import './managerdash.css';
import NotificationBell from "./NotificationBell";
import ClaimProgressCircle from "../components/ClaimProgressCircle";

const ManagerDashboard = () => {
  const [submittedClaims, setSubmittedClaims] = useState([]);
  const [reviewedClaims, setReviewedClaims] = useState([]);
  const [commentMap, setCommentMap] = useState({});
  const [commentBoxVisibleFor, setCommentBoxVisibleFor] = useState(null);
  const [expandedEmployee, setExpandedEmployee] = useState(null);
  const [selectedClaim, setSelectedClaim] = useState(null);

  const getManagerEmail = () => localStorage.getItem("userEmail") || "";

  const getClaimAmountNum = (c) => {
    const raw = c.claimAmount ?? c.amount ?? 0;
    const n = Number(raw);
    return isNaN(n) ? 0 : n;
  };

  const getClaimParticular = (c) => c.particular || c.expenseType || 'No Particular';

  useEffect(() => {
    fetchClaims();
  }, []);

  const fetchClaims = async () => {
    try {
      const managerEmail = getManagerEmail();
      const res = await fetch('http://localhost:5000/api/get-claims');
      const all = await res.json();

      const submitted = all.filter(
        (c) => c.status === 'Submitted' && c.assignedManagerEmail === managerEmail
      );
      setSubmittedClaims(submitted);
      const reviewedRes = await fetch(`http://localhost:5000/api/reviewed_claims?managerEmail=${managerEmail}`);
      const reviewedData = await reviewedRes.json();

      const reviewed = Object.values(reviewedData).flat();

      setReviewedClaims(reviewed);
    } catch (err) {
      console.error('Error fetching claims:', err);
    }
  };

  const handleCommentChange = (claimId, value) => {
    setCommentMap((prev) => ({ ...prev, [claimId]: value }));
  };

  const handleAction = async (claimId, action) => {
    const comment = commentMap[claimId] || '';
    const managerEmail = getManagerEmail();

    if (action === 'Rejected' && !comment.trim()) {
      alert("Please add a comment before rejecting.");
      return;
    }

    try {
      const res = await fetch(`http://localhost:5000/api/claims/${claimId}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, comment, managerEmail })
      });

      if (res.ok) {
        alert(`Claim ${action}ed successfully.`);
        fetchClaims();
        setCommentBoxVisibleFor(null);
        setCommentMap((prev) => ({ ...prev, [claimId]: '' }));
      } else {
        const result = await res.text(); 
        console.error("Approval failed:", result);
        alert("Error approving claim. Check console for details.");
      }
    } catch (err) {
      console.error('Action error:', err);
      alert("Unexpected error occurred.");
    }
  };

  const fetchClaimById = async (claimId) => {
    try {
      const res = await fetch(`http://localhost:5000/api/claim/${claimId}`);
      if (res.ok) {
        const claim = await res.json();
        setSelectedClaim(claim);
      }
    } catch (err) {
      console.error("Error fetching claim details:", err);
    }
  };

  const groupByEmployee = (arr) =>
    arr.reduce((acc, claim) => {
      const email = claim.submittedBy || 'unknown@example.com';
      if (!acc[email]) acc[email] = [];
      acc[email].push(claim);
      return acc;
    }, {});

  const groupSubmitted = groupByEmployee(submittedClaims);
  const groupReviewed = groupByEmployee(reviewedClaims);

  return (
    
      
    
    <div className="dashboard-container-flex">
      <NotificationBell onNotificationClick={(notif) => {
        if (notif.claimId) fetchClaimById(notif.claimId);
      }} />

      {selectedClaim && (
        <div className="claim-details-modal">
          <h3>Claim Details</h3>
          <p><b>Employee:</b> {selectedClaim.submittedBy}</p>
          <p><b>Particular:</b> {getClaimParticular(selectedClaim)}</p>
          <p><b>Amount:</b> ₹{getClaimAmountNum(selectedClaim)}</p>
          <p><b>Status:</b> {selectedClaim.status}</p>
          <button onClick={() => setSelectedClaim(null)}>Close</button>
        </div>
      )}

      
      <div className="left-panel">
        <h2>Manager Dashboard - Pending Claims</h2>
        {Object.keys(groupSubmitted).length === 0 ? (
          <p>No submitted claims.</p>
        ) : (
          <table className="claim-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Total Amount</th>
                <th>Claims</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(groupSubmitted).map(([email, claims]) => {
                const total = claims.reduce((sum, c) => sum + getClaimAmountNum(c), 0);
                return (
                  <tr key={email}>
                    <td>{email}</td>
                    <td>₹{total}</td>
                    <td>
                      <ul>
                        {claims.map((c) => (
                          <li key={c._id}>
                            {getClaimParticular(c)} — ₹{getClaimAmountNum(c)} ({c.date || 'N/A'})
                            <ClaimProgressCircle status={c.status || 'Submitted'} auditTrail={c.auditTrail} />


                          </li>
                        ))}
                      </ul>
                    </td>
                    <td>
                      {claims.map((claim) => (
                        <div key={claim._id} className="action-block">
                          <div className="action-buttons">
                            <button onClick={() => handleAction(claim._id, 'Approved')}>✅</button>
                            <button onClick={() => setCommentBoxVisibleFor(claim._id)}>❌</button>
                          </div>
                          {commentBoxVisibleFor === claim._id && (
                            <div className="comment-block">
                              <textarea
                                placeholder="Enter reason for rejection"
                                value={commentMap[claim._id] || ''}
                                onChange={(e) => handleCommentChange(claim._id, e.target.value)}
                              />
                              <button onClick={() => handleAction(claim._id, 'Rejected')}>Confirm ❌</button>
                            </div>
                          )}
                        </div>
                      ))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

   
      <div className="right-panel">
        <h2>Reviewed Claims</h2>
        {Object.keys(groupReviewed).length === 0 ? (
          <p>No reviewed claims yet.</p>
        ) : (
          Object.entries(groupReviewed).map(([email, claims]) => (
            <div key={email} className="reviewed-employee">
              <h4
                style={{ cursor: 'pointer' }}
                onClick={() =>{
                  console.log("Toggling:", email);
                   setExpandedEmployee((prev) => (prev === email ? null : email));
                }}
              >
                {email}
              </h4>
              {expandedEmployee === email && (
                <ul>
                  {claims.map((c) => (
                    <li key={c._id}>
                      <strong>Status:</strong> {c.status}<br />
                      <strong>Particular:</strong> {getClaimParticular(c)}<br />
                      <strong>Amount:</strong> ₹{getClaimAmountNum(c)}<br />
                      <strong>Date:</strong> {c.date || 'N/A'}<br />
                      <ClaimProgressCircle status={c.status || 'Submitted'} auditTrail={c.auditTrail} />


                      <strong>Comments:</strong>
                      <ul>
                        {c.comments?.length
                          ? c.comments.map((com, i) => (
                              <li key={i}>
                                <strong>{com.by}</strong>: {com.text} <em>({com.at})</em>
                              </li>
                            ))
                          : <li>No comments</li>}
                      </ul>
                      <hr />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))
        )}
      </div>
    </div>
    
  );
};

export default ManagerDashboard;