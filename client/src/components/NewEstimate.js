import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getClaims, createEstimate } from '../api';
import Layout from './Layout';
import './NewEstimate.css';

function NewEstimate() {
  const [claims, setClaims] = useState([]);
  const [formData, setFormData] = useState({
    claim_id: '',
    parts_cost: '',
    labor_cost: '',
    damage_side: '',
    part_details: '',
    notes: ''
  });
  const [totalCost, setTotalCost] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedClaim, setSelectedClaim] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchClaims();
  }, []);

  useEffect(() => {
    // Auto-calculate total cost
    const parts = parseFloat(formData.parts_cost) || 0;
    const labor = parseFloat(formData.labor_cost) || 0;
    setTotalCost(parts + labor);
  }, [formData.parts_cost, formData.labor_cost]);

  const fetchClaims = async () => {
    try {
      const data = await getClaims(1, 1000); // Get all claims
      // Show all claims (garage can create estimates for any claim)
      setClaims(data.claims);
    } catch (err) {
      console.error('Error fetching claims:', err);
      setError('Failed to load claims');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === 'claim_id') {
      const claim = claims.find(c => c.claim_id === parseInt(value));
      setSelectedClaim(claim);

      // Validate against claim amount if available
      if (claim && claim.claim_amount) {
        const parts = parseFloat(formData.parts_cost) || 0;
        const labor = parseFloat(formData.labor_cost) || 0;
        const total = parts + labor;

        if (total > claim.claim_amount) {
          setError(`Warning: Estimate total (OMR ${total.toFixed(3)}) exceeds claim amount (OMR ${claim.claim_amount.toFixed(3)})`);
        }
      }
    }

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validation
    if (!formData.claim_id) {
      setError('Please select a claim');
      return;
    }

    if (!formData.parts_cost || parseFloat(formData.parts_cost) < 0) {
      setError('Please enter a valid parts cost (must be 0 or greater)');
      return;
    }

    if (!formData.labor_cost || parseFloat(formData.labor_cost) < 0) {
      setError('Please enter a valid labor cost (must be 0 or greater)');
      return;
    }

    // Validate total doesn't exceed reasonable limits
    if (totalCost > 100000) {
      setError('Total estimate cost cannot exceed OMR 100,000');
      return;
    }

    if (totalCost === 0) {
      setError('Total estimate cost must be greater than 0');
      return;
    }

    // Warning if estimate exceeds claim amount
    if (selectedClaim && selectedClaim.claim_amount && totalCost > selectedClaim.claim_amount) {
      const confirmSubmit = window.confirm(
        `Warning: Your estimate (OMR ${totalCost.toFixed(3)}) exceeds the claim amount (OMR ${selectedClaim.claim_amount.toFixed(3)}). Do you want to proceed?`
      );
      if (!confirmSubmit) return;
    }

    try {
      setLoading(true);

      // Get user info from localStorage
      const user = JSON.parse(localStorage.getItem('user') || '{}');

      const estimateData = {
        claim_id: parseInt(formData.claim_id),
        parts_cost: parseFloat(formData.parts_cost),
        labor_cost: parseFloat(formData.labor_cost),
        damage_side: formData.damage_side || null,
        part_details: formData.part_details || null,
        notes: formData.notes || null,
        created_by_user_id: user.user_id || null
      };

      const response = await createEstimate(estimateData);

      setSuccess(`Estimate created successfully! Estimate #${response.estimate_number}`);

      // Reset form
      setFormData({
        claim_id: '',
        parts_cost: '',
        labor_cost: '',
        damage_side: '',
        part_details: '',
        notes: ''
      });
      setSelectedClaim(null);
      setTotalCost(0);

      // Redirect to estimates list after 2 seconds
      setTimeout(() => {
        navigate('/estimates');
      }, 2000);

    } catch (err) {
      console.error('Error creating estimate:', err);
      setError(err.response?.data?.error || 'Failed to create estimate. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/estimates');
  };

  const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return 'OMR 0.000';
    return new Intl.NumberFormat('en-OM', {
      style: 'currency',
      currency: 'OMR',
      minimumFractionDigits: 3,
      maximumFractionDigits: 3
    }).format(amount);
  };

  return (
    <Layout>
      <div className="new-estimate-container">
      <header className="new-estimate-header">
        <div className="header-content">
          <h1>Create New Estimate</h1>
          <button onClick={handleCancel} className="cancel-header-button">
            Cancel
          </button>
        </div>
      </header>

      <main className="new-estimate-main">
        {error && (
          <div className="alert alert-error">
            <span className="alert-icon">⚠</span>
            {error}
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            <span className="alert-icon">✓</span>
            {success}
          </div>
        )}

        <div className="form-section">
          <h2>Estimate Details</h2>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="claim_id">
                Select Claim <span className="required">*</span>
              </label>
              <select
                id="claim_id"
                name="claim_id"
                value={formData.claim_id}
                onChange={handleChange}
                required
                className="form-control"
              >
                <option value="">-- Select a Claim --</option>
                {claims.map(claim => (
                  <option key={claim.claim_id} value={claim.claim_id}>
                    #{claim.claim_number} - {claim.insured_name} - {claim.vehicle_make} {claim.vehicle_model}
                    {claim.claim_amount ? ` (Claim Amount: ${formatCurrency(claim.claim_amount)})` : ''}
                  </option>
                ))}
              </select>
              {claims.length === 0 && (
                <small className="form-text text-muted">
                  No claims available. Please create a claim first.
                </small>
              )}
            </div>

            {selectedClaim && (
              <div className="selected-claim-info">
                <h3>Selected Claim Information</h3>
                <div className="info-grid">
                  <div className="info-item">
                    <strong>Claim Number:</strong> {selectedClaim.claim_number}
                  </div>
                  <div className="info-item">
                    <strong>Insured Name:</strong> {selectedClaim.insured_name}
                  </div>
                  <div className="info-item">
                    <strong>Vehicle:</strong> {selectedClaim.vehicle_year} {selectedClaim.vehicle_make} {selectedClaim.vehicle_model}
                  </div>
                  <div className="info-item">
                    <strong>Plate:</strong> {selectedClaim.vehicle_plate || 'N/A'}
                  </div>
                  <div className="info-item">
                    <strong>Claim Amount:</strong> {formatCurrency(selectedClaim.claim_amount)}
                  </div>
                  <div className="info-item">
                    <strong>Status:</strong> {selectedClaim.claim_status}
                  </div>
                </div>
              </div>
            )}

            <div className="cost-section">
              <h3>Cost Breakdown</h3>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="damage_side">
                    Damage Side
                  </label>
                  <select
                    id="damage_side"
                    name="damage_side"
                    value={formData.damage_side}
                    onChange={handleChange}
                    className="form-control"
                  >
                    <option value="">-- Select Damage Side --</option>
                    <option value="Front">Front</option>
                    <option value="Rear">Rear</option>
                    <option value="Left Side">Left Side</option>
                    <option value="Right Side">Right Side</option>
                    <option value="Front Left">Front Left</option>
                    <option value="Front Right">Front Right</option>
                    <option value="Rear Left">Rear Left</option>
                    <option value="Rear Right">Rear Right</option>
                    <option value="Top">Top</option>
                    <option value="Bottom">Bottom</option>
                    <option value="Multiple Areas">Multiple Areas</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="part_details">
                    Part Details
                  </label>
                  <input
                    type="text"
                    id="part_details"
                    name="part_details"
                    value={formData.part_details}
                    onChange={handleChange}
                    className="form-control"
                    placeholder="e.g., Front Bumper, Hood, Headlight, etc."
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="parts_cost">
                    Parts Cost (OMR) <span className="required">*</span>
                  </label>
                  <input
                    type="number"
                    id="parts_cost"
                    name="parts_cost"
                    value={formData.parts_cost}
                    onChange={handleChange}
                    min="0"
                    step="0.001"
                    required
                    className="form-control"
                    placeholder="0.000"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="labor_cost">
                    Labor Cost (OMR) <span className="required">*</span>
                  </label>
                  <input
                    type="number"
                    id="labor_cost"
                    name="labor_cost"
                    value={formData.labor_cost}
                    onChange={handleChange}
                    min="0"
                    step="0.001"
                    required
                    className="form-control"
                    placeholder="0.000"
                  />
                </div>
              </div>

              <div className="total-cost-display">
                <strong>Total Estimate Cost:</strong>
                <span className="total-amount">{formatCurrency(totalCost)}</span>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="notes">Notes / Additional Details</label>
              <textarea
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows="4"
                className="form-control"
                placeholder="Enter any additional notes, parts breakdown, or repair details..."
              />
            </div>

            <div className="form-actions">
              <button
                type="button"
                onClick={handleCancel}
                className="btn btn-secondary"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading || claims.length === 0}
              >
                {loading ? 'Creating Estimate...' : 'Create Estimate'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
    </Layout>
  );
}

export default NewEstimate;
