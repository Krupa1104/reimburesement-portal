import React, { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";
import "./ClaimAnalyticsDashboard.css";

const STATUS_META = {
  Pending:  { label: "Pending",  color: "#ff9800" },
  Approved: { label: "Approved", color: "#4caf50" },
  Rejected: { label: "Rejected", color: "#f44336" },
  Paid:     { label: "Paid",     color: "#2196f3" },
  Unknown:  { label: "Unknown",  color: "#9e9e9e" }
};

const BucketCard = ({ bucket }) => {
  const keys = ["Pending", "Approved", "Rejected", "Paid", "Unknown"];
  const total = keys.reduce((sum, k) => sum + (bucket[k] || 0), 0);
  return (
    <div className="cad-bucket-card">
      <h4>{bucket.label}</h4>
      {total === 0 ? (
        <p className="cad-empty">No claims.</p>
      ) : (
        <ul>
          {keys.map((k) =>
            bucket[k] ? (
              <li key={k}>
                <span className="cad-color-dot" style={{ background: STATUS_META[k].color }} />
                {STATUS_META[k].label}: {bucket[k]}
              </li>
            ) : null
          )}
        </ul>
      )}
    </div>
  );
};
const StackedChart = ({ title, data, xKey }) => {
  const keys = ["Pending", "Approved", "Rejected", "Paid"]; 
  return (
    <div className="cad-chart-card">
      <h3>{title}</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey={xKey} />
          <YAxis allowDecimals={false} />
          <Tooltip />
          <Legend />
          {keys.map((k) => (
            <Bar key={k} dataKey={k} stackId="a" fill={STATUS_META[k].color} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};export default function ClaimAnalyticsDashboard({ emailFilter, excludeEmail }) {
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState("");

  const buildUrl = () => {
    const params = [];
    if (emailFilter) params.push(`email=${encodeURIComponent(emailFilter)}`);
    if (excludeEmail) params.push(`exclude=${encodeURIComponent(excludeEmail)}`);
    const qs = params.length ? `?${params.join("&")}` : "";
    return `http://localhost:5000/api/claim-analytics${qs}`;
  };

  const fetchAnalytics = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(buildUrl());
      if (!res.ok) throw new Error(`HTTP ${res.STATUS}`);
      const data = await res.json();
      setAnalytics(data);
    } catch (err) {
      console.error("Analytics fetch error:", err);
      setError("Failed to load analytics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [emailFilter, excludeEmail]);

  if (loading) return <p className="cad-loading">Loading analytics…</p>;
  if (error) return <p className="cad-error">{error}</p>;
  if (!analytics) return null;

  const { buckets, last7Days, last30Days, last12Months, byYear, totals } = analytics;

  return (
    <div className="cad-container cad-slide-down">
      <p className="cad-generated-at">Generated: {analytics.generatedAt}</p>

      
      <div className="cad-totals-row">
      {Object.entries(STATUS_META).map(([k, meta]) => (
        <div key={k} className="cad-total-pill" style={{ borderColor: meta.color }}>
         <span className="cad-color-dot" style={{ background: meta.color }} />
          {meta.label}: {totals[k] || 0}
      </div>
      ))}

        <div className="cad-total-pill cad-all">
          Total: {analytics.total}
        </div>
      </div>

      
      <div className="cad-buckets-grid">
        <BucketCard bucket={buckets.fewDays} />
        <BucketCard bucket={buckets.oneMonth} />
        <BucketCard bucket={buckets.oneYear} />
        <BucketCard bucket={buckets.older} />
      </div>

      
      <StackedChart title="Last 7 Days (Daily)" data={last7Days} xKey="date" />
      <StackedChart title="Last 30 Days (Daily)" data={last30Days} xKey="date" />
      <StackedChart title="Last 12 Months (Monthly)" data={last12Months} xKey="month" />
      <StackedChart title="By Year (All Records)" data={byYear} xKey="year" />
    </div>
  );
}