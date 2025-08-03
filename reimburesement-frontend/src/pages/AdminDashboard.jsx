
import React, { useEffect, useState, useRef } from 'react';
import './AdminDashboard.css';
import Navbar from "../components/navbar"; 

const API = 'http://localhost:5000';

export default function AdminDashboard() {
  const [pendingUsers, setPendingUsers] = useState([]);
  const [editPermissions, setEditPermissions] = useState({});
  const [message, setMessage] = useState('');

  const [showProjectForm, setShowProjectForm] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projects, setProjects] = useState([]);
  const formRef = useRef(null);
  const [policies, setPolicies] = useState({
  travelRates: { Car: 12, Bus: 8, Bike: 4 },
  foodAllowance: 150
});

  useEffect(() => {
    fetchPendingUsers();
    fetchPermissions();
    fetchProjects();
  }, []);

  const fetchPendingUsers = async () => {
    try {
      const res = await fetch(`${API}/api/auth/pending-users`);
      const data = await res.json();
      setPendingUsers(data);
    } catch (err) {
      console.error("Error fetching users:", err);
    }
  };

  const fetchPermissions = async () => {
    try {
      const res = await fetch(`${API}/api/auth/permissions`);
      const data = await res.json();
      const permissionMap = {};
      data.forEach(({ role, permissions }) => permissionMap[role] = permissions);
      setEditPermissions(permissionMap);
    } catch (err) {
      console.error("Error fetching permissions:", err);
    }
  };

  const fetchProjects = async () => {
    try {
      const res = await fetch(`${API}/api/auth/projects`);
      const data = await res.json();
      setProjects(data);
    } catch (err) {
      console.error("Error fetching projects:", err);
    }
  };

  const createProject = async (e) => {
    e.preventDefault();
    if (!projectName.trim()) return;
    try {
      const res = await fetch(`${API}/api/auth/create-project`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: projectName })
      });
      const result = await res.json();
      setMessage(result.message);
      setProjectName('');
      setShowProjectForm(false);
      fetchProjects(); 
    } catch (err) {
      console.error("Error creating project:", err);
    }
  };

  const approveUser = async (email) => {
    try {
      const res = await fetch(`${API}/api/auth/approve-user`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const result = await res.json();
      setMessage(result.message);
      fetchPendingUsers();
    } catch (err) {
      console.error("Approval error:", err);
    }
  };

  const handlePermissionSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/api/auth/update-permissions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editPermissions)
      });
      const result = await res.json();
      setMessage(result.message || 'Permissions updated.');
    } catch (err) {
      alert('Error saving permissions.');
      console.error(err);
    }
  };

  const fetchPolicies = async () => {
  try {
    const res = await fetch(`${API}/api/auth/policies`);
    const data = await res.json();
    setPolicies(data);
  } catch (err) {
    console.error("Error fetching policies:", err);
  }
};

useEffect(() => {
  fetchPolicies();
}, []);

  return (
    <div>
    <Navbar />
    <div className="admin-container">
      <h1>Admin Dashboard</h1>

      <div className="dashboard-content">
        
        <div className="main-section">
          <section>
            <h2>Role-Based Permissions</h2>
            <form ref={formRef} onSubmit={handlePermissionSubmit}>
              <div className="rules-container">
                {Object.keys(editPermissions).map((role) => (
                  <div className="rule-card" key={role}>
                    <h3>{role.toUpperCase()}</h3>
                    <ul>
                      {Object.entries(editPermissions[role]).map(([perm, val]) => (
                        <li key={perm}>
                          <label>
                            <input
                              type="checkbox"
                              checked={val}
                              onChange={(e) => {
                                setEditPermissions(prev => ({
                                  ...prev,
                                  [role]: {
                                    ...prev[role],
                                    [perm]: e.target.checked
                                  }
                                }));
                              }}
                            />
                            {perm}
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <button type="submit" className="save-btn">Save Permissions</button>
            </form>
          </section>

          <section>
  <h2>Policies</h2>
  <form onSubmit={async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/api/auth/policies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(policies),
      });
      const result = await res.json();
      setMessage(result.message);
    } catch (err) {
      console.error("Error updating policies:", err);
    }
  }}>
    <div className="policy-form">
      <h4>Travel Rates (per km)</h4>
      {['Car', 'Bus', 'Bike'].map((mode) => (
        <div key={mode}>
          <label>{mode}: </label>
          <input
            type="number"
            value={policies.travelRates[mode]}
            onChange={(e) =>
              setPolicies((prev) => ({
                ...prev,
                travelRates: {
                  ...prev.travelRates,
                  [mode]: parseInt(e.target.value)
                }
              }))
            }
          />
        </div>
      ))}
      <h4>Food Allowance</h4>
      <input
        type="number"
        value={policies.foodAllowance}
        onChange={(e) =>
          setPolicies((prev) => ({ ...prev, foodAllowance: parseInt(e.target.value) }))
        }
      />
      <button type="submit">Update Policies</button>
    </div>
  </form>
</section>


          <section>
            <h2>Pending User Approvals</h2>
            {pendingUsers.length === 0 ? (
              <p>No users pending approval.</p>
            ) : (
              <table className="user-table">
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Department</th>
                    <th>Approve</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingUsers.map((user) => (
                    <tr key={user._id}>
                      <td>{user.email}</td>
                      <td>{user.role}</td>
                      <td>{user.department}</td>
                      <td>
                        <button onClick={() => approveUser(user.email)}>Approve</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>

        
        <div className="project-section">
          <div className="project-header">
            <h2>Projects</h2>
            <button onClick={() => setShowProjectForm(!showProjectForm)}>
              {showProjectForm ? 'Cancel' : 'Create Project'}
            </button>
          </div>

          {showProjectForm && (
            <form className="project-form" onSubmit={createProject}>
              <input
                type="text"
                placeholder="Project name"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                required
              />
              <button type="submit">Add Project</button>
            </form>
          )}

          <ul className="project-list">
            {projects.map((proj) => (
              <li key={proj._id}>{proj.name}</li>
            ))}
          </ul>
        </div>
      </div>

      {message && <p className="message">{message}</p>}
    </div>
    </div>
    

    
  );
}
