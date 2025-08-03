
import React, { useEffect, useState } from "react";
import './financedash.css';
import { useSearchParams } from "react-router-dom";
import ClaimProgressCircle from "../components/ClaimProgressCircle"; 

const FinanceDashboard = () => {
  const [claims, setClaims] = useState([]);
  const [selected, setSelected] = useState([]);
  const [messages, setMessages] = useState([]);
  const [filters, setFilters] = useState({
    department: "",
    min_amount: "",
    max_age_days: "",
  });

  const [searchParams] = useSearchParams();
  const rawType = searchParams.get("type");
  const statusType = rawType === "Pending" ? "Approved" : (rawType || "Approved");
  const fetchClaims = async () => {
    const query = Object.entries(filters)
      .filter(([_, v]) => v !== "")
      .map(([k, v]) => $`{k}=${v}`)
      .join("&");

    try {
      const res = await fetch(
        `http://localhost:5000/api/finance/claims?status=${statusType}&${query}`
      );
      const data = await res.json();

      let filteredClaims = data.claims || [];

      if (statusType === "Rejected") {
        filteredClaims = filteredClaims.filter((claim) => {
          const audit = claim.auditTrail || [];
          const lastRejected = [...audit].reverse().find(a => a.action === "Rejected");
          return lastRejected && lastRejected.by.toLowerCase().includes("finance");
        });
      }

      setClaims(filteredClaims);
    } catch (err) {
      alert("Failed to load claims");
    }
  };

  useEffect(() => {
    fetchClaims();
  }, [statusType]);

  const handleCheck = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const markAsPaid = async () => {
    if (!selected.length) return alert("Select at least one claim");

    try {
      const res = await fetch("http://localhost:5000/api/finance/mark-paid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ claim_ids: selected }),
      });
      const data = await res.json();
      alert(data.message);

      const paidMsgs = claims
        .filter((c) => selected.includes(c._id))
        .map((c) => ({ type: "paid", email: c.submittedBy }));
      setMessages(paidMsgs);

      setSelected([]);
      await fetchClaims();
    } catch (err) {
      alert("Failed to mark as paid");
    }
  };

  const rejectSelected = async () => {
    if (!selected.length) return alert("Select at least one claim");

    const comment = prompt("Enter reason for rejection:");
    if (!comment) return alert("Rejection cancelled. Comment is required.");

    try {
      const res = await fetch("http://localhost:5000/api/finance/reject-claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ claim_ids: selected, comment }),
      });
      const data = await res.json();
      alert(data.message);

      const rejectMsgs = claims
        .filter((c) => selected.includes(c._id))
        .map((c) => ({ type: "rejected", email: c.submittedBy, comment }));
      setMessages(rejectMsgs);

      setSelected([]);
      await fetchClaims();
    } catch (err) {
      alert("Failed to reject claims");
    }
  };

  const exportCSV = () => {
    window.open("http://localhost:5000/api/finance/export-approved", "_blank");
  };

  const getStatusTag = (status) => {
    const base = "px-2 py-1 rounded text-white text-sm";
    switch (status) {
      case "Approved":
        return <span className={`${base} bg-green-600`}>{status}</span>;
      case "Rejected":
        return <span className={`${base} bg-red-600`}>{status}</span>;
      case "Paid":
        return <span className={`${base} bg-purple-600`}>{status}</span>;
      default:
        return <span className={`${base} bg-gray-400`}>{status}</span>;
    }
  };

  return (
    <div className="p-4">
      <h1 className="text-3xl font-bold mb-4">Finance Dashboard</h1>

      
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          placeholder="Department"
          value={filters.department}
          onChange={(e) =>
            setFilters({ ...filters, department: e.target.value })
          }
          className="border p-2 rounded"
        />
        <input
          placeholder="Min Amount"
          type="number"
          value={filters.min_amount}
          onChange={(e) =>
            setFilters({ ...filters, min_amount: e.target.value })
          }
          className="border p-2 rounded"
        />
        <input
          placeholder="Max Age (days)"
          type="number"
          value={filters.max_age_days}
          onChange={(e) =>
            setFilters({ ...filters, max_age_days: e.target.value })
          }
          className="border p-2 rounded"
        />
        <button onClick={fetchClaims} className="finance-actions-button">
          Apply Filters
        </button>
        <button onClick={exportCSV} className="finance-actions-button">
          Export CSV
        </button>
      </div>

      
      <table className="w-full border">
        <thead>
          <tr className="bg-gray-100">
            <th></th>
            <th>ID</th>
            <th>Employee</th>
            <th>Amount</th>
            <th>Department</th>
            <th>Status</th>
            <th>Progress</th> 
          </tr>
        </thead>
        <tbody>
          {claims.map((claim) => (
            <tr key={claim._id} className="border">
              <td className="text-center">
                <input
                  type="checkbox"
                  checked={selected.includes(claim._id)}
                  onChange={() => handleCheck(claim._id)}
                />
              </td>
              <td>{claim._id}</td>
              <td>{claim.submittedBy}</td>
              <td>{claim.claimAmount || "-"}</td>
              <td>{claim.department || "-"}</td>
              <td>{getStatusTag(claim.status)}</td>
              <td>
                <details>
                  <summary className="cursor-pointer text-blue-500 hover:underline">
                    🔄 Show Progress
                  </summary>
                  <ClaimProgressCircle status={claim.status} auditTrail={claim.auditTrail} />
                </details>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      
      {statusType === "Approved" && (
        <div className="finance-actions">
          <button onClick={markAsPaid}>Mark Selected as Paid</button>
          <button onClick={rejectSelected}>Reject Selected</button>
        </div>
      )}

      <div className="mt-6">
        {messages.length > 0 && (
          <div className="bg-gray-100 p-4 rounded shadow">
            <h3 className="font-semibold text-lg mb-2">Recent Actions</h3>
            <ul className="list-disc pl-6 text-sm">
              {messages.map((msg, idx) => (
                <li key={idx} className={msg.type === "paid" ? "text-purple-700" : "text-red-700"}>
                  {msg.type === "paid" ? (
                    <>✅ Claim by <strong>{msg.email}</strong> marked as <strong>Paid</strong>.</>
                  ) : (
                    <>❌ Claim by <strong>{msg.email}</strong> <strong>Rejected</strong>. Reason: {msg.comment}</>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default FinanceDashboard;
