import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getClaims, createEstimate, createLineItem, uploadLineItemAttachment } from '../api';
import Layout from './Layout';
import './NewEstimate.css';

function NewEstimate() {
  const [claims, setClaims] = useState([]);
  const [formData, setFormData] = useState({
    claim_id: '',
    damage_side: '',
    part_details: '',
    notes: ''
  });
  const [lineItems, setLineItems] = useState([
    { item_type: 'part', item_description: '', quantity: 1, unit_price: '', attachment: null }
  ]);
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
    // Auto-calculate total cost from all line items
    const total = lineItems.reduce((sum, item) => {
      const qty = parseFloat(item.quantity) || 0;
      const price = parseFloat(item.unit_price) || 0;
      return sum + (qty * price);
    }, 0);
    setTotalCost(total);
  }, [lineItems]);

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
    }

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleLineItemChange = (index, field, value) => {
    const newLineItems = [...lineItems];
    newLineItems[index][field] = value;
    setLineItems(newLineItems);
  };

  const handleLineItemFileChange = (index, file) => {
    const newLineItems = [...lineItems];
    newLineItems[index].attachment = file;
    setLineItems(newLineItems);
  };

  const addLineItem = () => {
    setLineItems([...lineItems, { item_type: 'part', item_description: '', quantity: 1, unit_price: '', attachment: null }]);
  };

  const removeLineItem = (index) => {
    if (lineItems.length > 1) {
      setLineItems(lineItems.filter((_, i) => i !== index));
    }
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

    // Validate line items
    if (lineItems.length === 0) {
      setError('Please add at least one line item');
      return;
    }

    for (let i = 0; i < lineItems.length; i++) {
      const item = lineItems[i];
      if (!item.item_description) {
        setError(`Line item ${i + 1}: Description is required`);
        return;
      }
      if (!item.unit_price || parseFloat(item.unit_price) <= 0) {
        setError(`Line item ${i + 1}: Unit price must be greater than 0`);
        return;
      }
      if (!item.quantity || parseFloat(item.quantity) <= 0) {
        setError(`Line item ${i + 1}: Quantity must be greater than 0`);
        return;
      }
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
      const userId = user.user_id || null;

      // Calculate total parts and labor costs for backward compatibility
      const partsCost = lineItems
        .filter(item => item.item_type === 'part')
        .reduce((sum, item) => sum + (parseFloat(item.quantity) * parseFloat(item.unit_price)), 0);

      const laborCost = lineItems
        .filter(item => item.item_type === 'labor')
        .reduce((sum, item) => sum + (parseFloat(item.quantity) * parseFloat(item.unit_price)), 0);

      // Create estimate
      const estimateData = {
        claim_id: parseInt(formData.claim_id),
        parts_cost: partsCost,
        labor_cost: laborCost,
        damage_side: formData.damage_side || null,
        part_details: formData.part_details || null,
        notes: formData.notes || null,
        created_by_user_id: userId
      };

      const estimateResponse = await createEstimate(estimateData);
      const estimateId = estimateResponse.estimate_id;

      // Create line items
      for (const item of lineItems) {
        const lineItemData = {
          estimate_id: estimateId,
          item_type: item.item_type,
          item_description: item.item_description,
          quantity: parseFloat(item.quantity),
          unit_price: parseFloat(item.unit_price),
          created_by: userId
        };

        const lineItemResponse = await createLineItem(lineItemData);

        // Upload attachment if exists
        if (item.attachment) {
          try {
            await uploadLineItemAttachment(
              lineItemResponse.line_item.line_item_id,
              item.attachment,
              item.attachment.name,
              '',
              userId
            );
          } catch (attachErr) {
            console.error('Error uploading attachment:', attachErr);
            // Continue even if attachment upload fails
          }
        }
      }

      setSuccess(`Estimate created successfully! Estimate #${estimateResponse.estimate_number}`);

      // Reset form
      setFormData({
        claim_id: '',
        damage_side: '',
        part_details: '',
        notes: ''
      });
      setLineItems([{ item_type: 'part', item_description: '', quantity: 1, unit_price: '', attachment: null }]);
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
              <h3>Cost Breakdown - Line Items</h3>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="damage_side">Damage Side</label>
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
                  <label htmlFor="part_details">Part Details</label>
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

              <div className="line-items-section">
                <h4>Items</h4>
                {lineItems.map((item, index) => (
                  <div key={index} className="line-item-row">
                    <div className="line-item-fields">
                      <div className="form-group line-item-type">
                        <label>Type *</label>
                        <select
                          value={item.item_type}
                          onChange={(e) => handleLineItemChange(index, 'item_type', e.target.value)}
                          className="form-control"
                          required
                        >
                          <option value="part">Part</option>
                          <option value="labor">Labor</option>
                          <option value="other">Other</option>
                        </select>
                      </div>

                      <div className="form-group line-item-description">
                        <label>Description *</label>
                        <input
                          type="text"
                          value={item.item_description}
                          onChange={(e) => handleLineItemChange(index, 'item_description', e.target.value)}
                          className="form-control"
                          placeholder="Item description"
                          required
                        />
                      </div>

                      <div className="form-group line-item-quantity">
                        <label>Qty *</label>
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => handleLineItemChange(index, 'quantity', e.target.value)}
                          className="form-control"
                          min="0"
                          step="0.01"
                          required
                        />
                      </div>

                      <div className="form-group line-item-price">
                        <label>Unit Price (OMR) *</label>
                        <input
                          type="number"
                          value={item.unit_price}
                          onChange={(e) => handleLineItemChange(index, 'unit_price', e.target.value)}
                          className="form-control"
                          min="0"
                          step="0.001"
                          placeholder="0.000"
                          required
                        />
                      </div>

                      <div className="form-group line-item-total">
                        <label>Total</label>
                        <div className="total-display">
                          {formatCurrency((parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0))}
                        </div>
                      </div>

                      <div className="form-group line-item-attachment">
                        <label>Attachment</label>
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={(e) => handleLineItemFileChange(index, e.target.files[0])}
                          className="form-control-file"
                        />
                        {item.attachment && (
                          <small className="file-selected">{item.attachment.name}</small>
                        )}
                      </div>

                      <div className="line-item-actions">
                        <button
                          type="button"
                          className="btn btn-remove"
                          onClick={() => removeLineItem(index)}
                          disabled={lineItems.length === 1}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  className="btn btn-add-line-item"
                  onClick={addLineItem}
                >
                  + Add Line Item
                </button>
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
