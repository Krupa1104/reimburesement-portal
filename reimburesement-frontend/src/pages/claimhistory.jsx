import React, { useEffect, useState } from 'react';
import axios from 'axios';
import './claimhistory.css';
import ClaimProgressCircle from "../components/ClaimProgressCircle";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

const ClaimHistory = () => {
  const userEmail = localStorage.getItem("userEmail");
  const [claims, setClaims] = useState([]);
  const [showStatus, setShowStatus] = useState(false);
  const [statusSummary, setStatusSummary] = useState(null);

  useEffect(() => {
    const fetchClaims = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/get-claims`);
        const filtered = res.data
          .filter(claim => claim.submittedBy === userEmail)
          .sort((a, b) => {
            const aTime = parseInt(a._id.substring(0, 8), 16) * 1000;
            const bTime = parseInt(b._id.substring(0, 8), 16) * 1000;
            return bTime - aTime;
          });
        setClaims(filtered);
      } catch (error) {
        console.error("Error fetching claims:", error);
      }
    };

    fetchClaims();
  }, [userEmail]);

  const toggleStatusSummary = async () => {
    if (!showStatus) {
      try {
        const res = await axios.get(`http://localhost:5000/api/claim-analytics?email=${userEmail}`);
        setStatusSummary(res.data);
      } catch (err) {
        console.error("Error fetching status:", err);
      }
    }
    setShowStatus(prev => !prev);
  };

  const getChartData = () => {
    if (!statusSummary || !statusSummary.buckets) return [];
    return Object.entries(statusSummary.buckets).map(([key, value]) => ({
      name: value.label,
      Submitted: value.Submitted || 0,
      Approved: value.Approved || 0,
      Rejected: value.Rejected || 0,
      Paid: value.Paid || 0,
    }));
  };

  return (
    <div className="claim-history">
      <h2>Your Claim History</h2>

      <button
        onClick={toggleStatusSummary}
        style={{
          marginBottom: '20px',
          padding: '8px 16px',
          background: '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '5px',
          cursor: 'pointer'
        }}
      >
        {showStatus ? '🔽 Hide Status Overview' : '📊 View Status'}
      </button>

      {showStatus && statusSummary && (
        <>
          <div className="status-summary">
            <h3>Status Overview (Table)</h3>
            <table className="status-table">
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Submitted</th>
                  <th>Approved</th>
                  <th>Rejected</th>
                  <th>Paid</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(statusSummary.buckets).map(([key, value]) => (
                  <tr key={key}>
                    <td>{value.label}</td>
                    <td>{value.Submitted || 0}</td>
                    <td>{value.Approved || 0}</td>
                    <td>{value.Rejected || 0}</td>
                    <td>{value.Paid || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ width: "100%", height: 300, marginTop: "40px" }}>
            <h3>Status Overview (Graph)</h3>
            <ResponsiveContainer>
              <BarChart data={getChartData()} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Submitted" stackId="a" fill="#8884d8" />
                <Bar dataKey="Approved" stackId="a" fill="#82ca9d" />
                <Bar dataKey="Rejected" stackId="a" fill="#f54242" />
                <Bar dataKey="Paid" stackId="a" fill="#ffc658" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{ marginTop: "60px" }} />
        </>
      )}

      
      {claims.length === 0 ? (
        <p>No claims found.</p>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Particular</th>
                <th>Claimed Amount</th>
                <th>Mode</th>
                <th>Status</th>
                <th>Comments</th>
                <th>Audit Trail</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {claims.map((claim, index) => (
                <tr key={index}>
                  <td>{claim.date || "—"}</td>
                  <td>{claim.particular || "—"}</td>
                  <td>{claim.claimAmount || "—"}</td>
                  <td>{claim.mode || "—"}</td>
                  <td>{claim.status || "—"}</td>
                  <td>
                    {claim.comments?.length > 0 ? (
                      <ul>
                        {claim.comments.map((c, i) => (
                          <li key={i}><strong>{c.by}</strong>: {c.message}</li>
                        ))}
                      </ul>
                    ) : "—"}
                  </td>
                  <td>
                    {claim.auditTrail?.length > 0 ? (
                      <div>
                        <ul>
                          {claim.auditTrail.map((entry, i) => (
                            <li key={i}>
                              {entry.action} by {entry.by} on {entry.at}
                            </li>
                          ))}
                        </ul>
                        <details style={{ marginTop: "5px" }}>
                          <summary style={{ cursor: "pointer", color: "#007bff" }}>
                            🔄 View Progress
                          </summary>
                          <ClaimProgressCircle status={claim.status} auditTrail={claim.auditTrail} />
                        </details>
                      </div>
                    ) : "—"}
                  </td>
                  <td>
                    {claim.status === "Rejected" && (
                      <button
                        style={{
                          backgroundColor: "#f39c12",
                          color: "white",
                          border: "none",
                          padding: "5px 10px",
                          borderRadius: "4px",
                          cursor: "pointer"
                        }}
                        onClick={() => {
                          localStorage.setItem("editClaim", JSON.stringify(claim));
                          window.location.href = "/employee/submit";
                        }}
                      >
                        ✏ Edit & Resubmit
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ClaimHistory;
