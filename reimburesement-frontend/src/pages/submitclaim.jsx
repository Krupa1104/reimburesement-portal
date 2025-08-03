import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useMemo } from 'react';
import './submitclaim.css';

const initialForm = {
  date: '',
  particular: '',
  mode: '',
  km: '',
  rate: '',
  claimAmount: '',
  description: '',
  attachment: null,
  billExist: '',
  justification: '',
  permittedAmount: '',
  costCenter: '',
  managerEmail: ''
};

const SubmitClaim = () => {
  const [currentForm, setCurrentForm] = useState({ ...initialForm });
  const [claims, setClaims] = useState([]);
  const [previewMode, setPreviewMode] = useState(false);
  const [projects, setProjects] = useState([]);
  const [managers, setManagers] = useState([]);
  const [accessDenied, setAccessDenied] = useState(false);
  const [formError, setFormError] = useState('');
  const [policies, setPolicies] = useState({ travelRates: {}, foodAllowance: 0 });
  const [ratePerKm, setRatePerKm] = useState({});
  const [foodRate, setFoodRate] = useState(0);

  useEffect(() => {
    fetch('http://localhost:5000/api/auth/policies')
      .then(res => res.json())
      .then(data => {
        setPolicies(data);
        setRatePerKm(data.travelRates || {});
        setFoodRate(data.foodAllowance || 0);
      })
      .catch((err) => console.error('Error fetching policies:', err));
  }, []);

  useEffect(() => {
    fetch('http://localhost:5000/api/auth/projects')
      .then((res) => res.json())
      .then((data) => setProjects(data))
      .catch((err) => console.error('Error fetching projects:', err));

    axios.get('http://localhost:5000/api/auth/managers')
      .then(res => setManagers(res.data))
      .catch(err => console.error('Error fetching managers:', err));

    fetchPermissions();

    const editClaim = localStorage.getItem("editClaim");
    if (editClaim) {
      const parsed = JSON.parse(editClaim);
      delete parsed._id;
      setCurrentForm(parsed);
      localStorage.removeItem("editClaim");
    }
  }, []);

  const fetchPermissions = async () => {
    const role = localStorage.getItem("userRole");
    if (!role) return;
    try {
      const res = await fetch(`http://localhost:5000/api/auth/permissions/${role}`);
      const data = await res.json();
      if (!data.canSubmitClaims) setAccessDenied(true);
    } catch (err) {
      console.error("Permission fetch error:", err);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let updatedForm = { ...currentForm, [name]: value };

    if (name === 'km' || name === 'mode') {
      const rate = ratePerKm[updatedForm.mode] || 0;
      updatedForm.rate = rate;
      updatedForm.permittedAmount = updatedForm.km ? rate * parseInt(updatedForm.km || 0) : '';
    } else if (name === 'particular' && value !== 'Travel') {
      updatedForm.km = '';
      updatedForm.mode = '';
      updatedForm.rate = value === 'Food' ? foodRate : '';
      updatedForm.permittedAmount = value === 'Food' ? foodRate : '';
    }

    setCurrentForm(updatedForm);
  };

  const handleFileChange = (e) => {
    setCurrentForm({ ...currentForm, attachment: e.target.files[0] });
  };

  const isFormValid = () => {
    const {
      date,
      particular,
      claimAmount,
      permittedAmount,
      description,
      billExist,
      costCenter,
      managerEmail
    } = currentForm;

    if (
      !date ||
      !particular ||
      !claimAmount ||
      !permittedAmount ||
      !description ||
      !billExist ||
      !costCenter ||
      !managerEmail
    ) {
      setFormError("Please fill in all required fields before saving.");
      return false;
    }

    setFormError('');
    return true;
  };

  const saveAndAddMore = () => {
    if (!isFormValid()) return;
    setClaims([...claims, currentForm]);
    setCurrentForm({ ...initialForm });
  };

  const saveAndPreview = () => {
    saveAndAddMore();
    setPreviewMode(true);
  };

  const handleEditClaim = (index) => {
    const updated = [...claims];
    const selectedClaim = updated.splice(index, 1)[0];
    setClaims(updated);
    setCurrentForm(selectedClaim);
    setPreviewMode(false);
  };

  const deleteClaim = (index) => {
    const updated = [...claims];
    updated.splice(index, 1);
    setClaims(updated);
  };

  const submitAllClaims = async () => {
    try {
      const userEmail = localStorage.getItem("userEmail");
      const res = await axios.post('http://localhost:5000/api/submit-claims', {
        claims: claims.map((claim) => ({
          ...claim,
          submittedBy: userEmail,
          assignedManagerEmail: claim.managerEmail
        }))
      });

      alert(res.data.message);
      setClaims([]);
      setCurrentForm({ ...initialForm });
      setPreviewMode(false);
    } catch (err) {
      console.error(err);
      alert('Submission failed');
    }
  };

  if (accessDenied) {
    return (
      <div className="submit-claim">
        <h2>Submit a Claim</h2>
        <p>You do not have permission to submit claims.</p>
      </div>
    );
  }


  const isReadyToSave = useMemo(() => isFormValid(), [currentForm]);
  return (
    <div className="submit-claim">
      <h2>Submit a Claim</h2>

      {!previewMode ? (
        <>
          <form className="claim-form">

            <label>Date: <span style={{ color: 'red' }}>*</span></label>
            <input type="date" name="date" value={currentForm.date} onChange={handleChange} required />

            <label>Cost Center: <span style={{ color: 'red' }}>*</span></label>
            <select name="costCenter" value={currentForm.costCenter} onChange={handleChange} required>
              <option value="">--Select Project--</option>
              {projects.map((proj) => (
                <option key={proj._id} value={proj.name}>{proj.name}</option>
              ))}
            </select>

            <label>Particular: <span style={{ color: 'red' }}>*</span></label>
            <select name="particular" value={currentForm.particular} onChange={handleChange} required>
              <option value="">--Select--</option>
              <option value="Travel">Travel</option>
              <option value="Food">Food</option>
            </select>

            {currentForm.particular === 'Travel' && (
              <>
                <label>Mode: <span style={{ color: 'red' }}>*</span></label>
                <select name="mode" value={currentForm.mode} onChange={handleChange}>
                  <option value="">--Select--</option>
                  <option value="Car">Car</option>
                  <option value="Bus">Bus</option>
                  <option value="Bike">Bike</option>
                </select>

                <label>KM: <span style={{ color: 'red' }}>*</span></label>
                <input type="number" name="km" value={currentForm.km} onChange={handleChange} />

                <label>Rate/km: <span style={{ color: 'red' }}>*</span></label>
                <input type="number" name="rate" value={currentForm.rate} readOnly />
              </>
            )}

            <label>Claim Amount: <span style={{ color: 'red' }}>*</span></label>
            <input type="number" name="claimAmount" value={currentForm.claimAmount} onChange={handleChange} />

            <label>Permitted Amount: <span style={{ color: 'red' }}>*</span></label>
            <input type="number" name="permittedAmount" value={currentForm.permittedAmount} readOnly />

            <label className="full-width">Description: <span style={{ color: 'red' }}>*</span></label>
            <input className="full-width" type="text" name="description" value={currentForm.description} onChange={handleChange} />

            <label className="full-width">Attachment:</label>
            <input className="full-width" type="file" name="attachment" onChange={handleFileChange} />

            <label>Bill Exist: <span style={{ color: 'red' }}>*</span></label>
            <select name="billExist" value={currentForm.billExist} onChange={handleChange}>
              <option value="">--Select--</option>
              <option value="Y">Yes</option>
              <option value="N">No</option>
            </select>

            <label className="full-width">Justification:</label>
            <input className="full-width" type="text" name="justification" value={currentForm.justification} onChange={handleChange} />

            <label>Assign to Manager: <span style={{ color: 'red' }}>*</span></label>
            <select name="managerEmail" value={currentForm.managerEmail} onChange={handleChange} required>
              <option value="">-- Select Manager --</option>
              {managers
                .filter(m => {
                  const currentEmail = localStorage.getItem("userEmail");
                  const role = localStorage.getItem("role");
                  return !(role === "manager" && m.email === currentEmail);
                })
                .map(m => (
                  <option key={m._id} value={m.email}>
                    {m.name} ({m.email})
                  </option>
                ))}
            </select>

            {!isReadyToSave && (
             <p style={{ color: 'red', marginTop: '0.5rem' }}>
              Please fill all required fields before saving.
             </p>
            )}

            <div className="buttons-row">
              <button type="button" onClick={saveAndAddMore} disabled={!isReadyToSave}>Save and Add More</button>
              <button type="button" onClick={saveAndPreview} disabled={!isReadyToSave}>Save</button>
            </div>
          </form>
        </>
      ) : (
        <div className="preview-claims">
          <h3>Preview Claims</h3>
          {claims.length === 0 && <p>No claims added yet.</p>}
          {claims.map((claim, index) => (
            <div className="claim-preview" key={index}>
              <details>
                <summary>{claim.date} - {claim.particular} - ₹{claim.claimAmount}</summary>
                <div className="claim-horizontal">
                  <p><strong>Cost Center:</strong> {claim.costCenter}</p>
                  <p><strong>Mode:</strong> {claim.mode || '-'}</p>
                  <p><strong>KM:</strong> {claim.km || '-'}</p>
                  <p><strong>Rate:</strong> {claim.rate || '-'}</p>
                  <p><strong>Permitted:</strong> ₹{claim.permittedAmount}</p>
                  <p><strong>Description:</strong> {claim.description}</p>
                  <p><strong>Bill Exist:</strong> {claim.billExist}</p>
                  <p><strong>Justification:</strong> {claim.justification}</p>
                  <p><strong>Manager:</strong> {claim.managerEmail}</p>
                </div>
              </details>
              <div className="preview-buttons">
                <button onClick={() => handleEditClaim(index)}>✏ Edit</button>
                <button onClick={() => deleteClaim(index)}>🗑 Delete</button>
              </div>
            </div>
          ))}
          <div style={{ marginTop: '2rem' }}>
            <button onClick={submitAllClaims}>✅ Submit All Claims</button>
            <button onClick={() => setPreviewMode(false)}>⬅ Back</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubmitClaim;
