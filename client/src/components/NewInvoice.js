import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getEstimates, createInvoice } from '../api';
import Layout from './Layout';
import './NewInvoice.css';

function NewInvoice() {
  const [approvedEstimates, setApprovedEstimates] = useState([]);
  const [formData, setFormData] = useState({
    estimate_id: '',
    claim_id: '',
    invoice_amount: '',
    notes: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedEstimate, setSelectedEstimate] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchApprovedEstimates();
  }, []);

  const fetchApprovedEstimates = async () => {
    try {
      // Fetch all approved estimates
      const data = await getEstimates(1, 1000, { status: 'Approved' });
      setApprovedEstimates(data.estimates);

      if (data.estimates.length === 0) {
        setError('No approved estimates available. Estimates must be approved before creating invoices.');
      }
    } catch (err) {
      console.error('Error fetching approved estimates:', err);
      setError('Failed to load approved estimates');
    }
  };

  const handleEstimateSelect = (e) => {
    const estimateId = parseInt(e.target.value);
    const estimate = approvedEstimates.find(est => est.estimate_id === estimateId);

    if (estimate) {
      setSelectedEstimate(estimate);
      setFormData({
        estimate_id: estimate.estimate_id,
        claim_id: estimate.claim_id,
        invoice_amount: estimate.total_amount || estimate.total_cost || '',
        notes: ''
      });
    } else {
      setSelectedEstimate(null);
      setFormData({
        estimate_id: '',
        claim_id: '',
        invoice_amount: '',
        notes: ''
      });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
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
    if (!formData.estimate_id) {
      setError('Please select an approved estimate');
      return;
    }

    if (!formData.invoice_amount || parseFloat(formData.invoice_amount) <= 0) {
      setError('Invoice amount must be greater than 0');
      return;
    }

    if (parseFloat(formData.invoice_amount) > 100000) {
      setError('Invoice amount cannot exceed OMR 100,000');
      return;
    }

    try {
      setLoading(true);

      // Get user info from localStorage
      const user = JSON.parse(localStorage.getItem('user') || '{}');

      const invoiceData = {
        claim_id: parseInt(formData.claim_id),
        estimate_id: parseInt(formData.estimate_id),
        invoice_amount: parseFloat(formData.invoice_amount),
        notes: formData.notes || null,
        created_by_user_id: user.user_id || null
      };

      const response = await createInvoice(invoiceData);

      setSuccess(`Invoice created successfully! Invoice #${response.invoice_number}`);

      // Reset form
      setFormData({
        estimate_id: '',
        claim_id: '',
        invoice_amount: '',
        notes: ''
      });
      setSelectedEstimate(null);

      // Refresh estimates
      fetchApprovedEstimates();

      // Redirect to invoices list after 2 seconds
      setTimeout(() => {
        navigate('/invoices');
      }, 2000);

    } catch (err) {
      console.error('Error creating invoice:', err);
      setError(err.response?.data?.error || 'Failed to create invoice. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/invoices');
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

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-OM', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <Layout>
      <div className="new-invoice-container">
      <header className="new-invoice-header">
        <div className="header-content">
          <h1>Create New Invoice</h1>
          <button onClick={handleCancel} className="cancel-header-button">
            Cancel
          </button>
        </div>
      </header>

      <main className="new-invoice-main">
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
          <h2>Invoice Details</h2>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="estimate_id">
                Select Approved Estimate <span className="required">*</span>
              </label>
              <select
                id="estimate_id"
                name="estimate_id"
                value={formData.estimate_id}
                onChange={handleEstimateSelect}
                required
                className="form-control"
              >
                <option value="">-- Select an Approved Estimate --</option>
                {approvedEstimates.map(estimate => (
                  <option key={estimate.estimate_id} value={estimate.estimate_id}>
                    #{estimate.estimate_number} - {estimate.insured_name} - {estimate.vehicle_make} {estimate.vehicle_model} - {formatCurrency(estimate.total_amount || estimate.total_cost)}
                  </option>
                ))}
              </select>
              {approvedEstimates.length === 0 && (
                <small className="form-text text-muted">
                  No approved estimates available. Only approved estimates can have invoices created.
                </small>
              )}
            </div>

            {selectedEstimate && (
              <div className="selected-estimate-info">
                <h3>Selected Estimate Information</h3>
                <div className="info-grid">
                  <div className="info-section">
                    <h4>Estimate Details</h4>
                    <div className="info-item">
                      <strong>Estimate Number:</strong> {selectedEstimate.estimate_number}
                    </div>
                    <div className="info-item">
                      <strong>Created:</strong> {formatDate(selectedEstimate.created_date)}
                    </div>
                    <div className="info-item">
                      <strong>Status:</strong> <span className="status-badge status-approved">Approved</span>
                    </div>
                  </div>

                  <div className="info-section">
                    <h4>Claim Details</h4>
                    <div className="info-item">
                      <strong>Claim Number:</strong> {selectedEstimate.claim_number}
                    </div>
                    <div className="info-item">
                      <strong>Insured Name:</strong> {selectedEstimate.insured_name}
                    </div>
                    <div className="info-item">
                      <strong>Vehicle:</strong> {selectedEstimate.vehicle_year} {selectedEstimate.vehicle_make} {selectedEstimate.vehicle_model}
                    </div>
                  </div>

                  <div className="info-section">
                    <h4>Cost Breakdown</h4>
                    <div className="info-item">
                      <strong>Parts Cost:</strong> {formatCurrency(selectedEstimate.parts_cost)}
                    </div>
                    <div className="info-item">
                      <strong>Labor Cost:</strong> {formatCurrency(selectedEstimate.labor_cost)}
                    </div>
                    <div className="info-item total-highlight">
                      <strong>Total Amount:</strong>
                      <span className="total-value">{formatCurrency(selectedEstimate.total_amount || selectedEstimate.total_cost)}</span>
                    </div>
                  </div>
                </div>

                {selectedEstimate.notes && (
                  <div className="estimate-notes">
                    <strong>Estimate Notes:</strong>
                    <p>{selectedEstimate.notes}</p>
                  </div>
                )}
              </div>
            )}

            <div className="invoice-section">
              <h3>Invoice Information</h3>

              <div className="form-group">
                <label htmlFor="invoice_amount">
                  Invoice Amount (OMR) <span className="required">*</span>
                </label>
                <input
                  type="number"
                  id="invoice_amount"
                  name="invoice_amount"
                  value={formData.invoice_amount}
                  onChange={handleChange}
                  min="0"
                  step="0.001"
                  required
                  className="form-control amount-input"
                  placeholder="0.000"
                />
                <small className="form-text text-muted">
                  Auto-populated from estimate. You can adjust if needed.
                </small>
              </div>

              <div className="form-group">
                <label htmlFor="notes">Invoice Notes / Terms & Conditions</label>
                <textarea
                  id="notes"
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  rows="5"
                  className="form-control"
                  placeholder="Enter any invoice notes, payment terms, or conditions..."
                />
              </div>

              <div className="invoice-info-box">
                <h4>Invoice Details</h4>
                <div className="detail-row">
                  <strong>Issue Date:</strong>
                  <span>{formatDate(new Date())}</span>
                </div>
                <div className="detail-row">
                  <strong>Due Date:</strong>
                  <span>{formatDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000))} (30 days)</span>
                </div>
                <div className="detail-row">
                  <strong>Initial Status:</strong>
                  <span className="status-badge status-draft">Draft</span>
                </div>
              </div>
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
                disabled={loading || approvedEstimates.length === 0}
              >
                {loading ? 'Creating Invoice...' : 'Create Invoice'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
    </Layout>
  );
}

export default NewInvoice;
