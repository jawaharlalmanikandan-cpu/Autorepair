import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getEstimates, updateEstimateStatus } from '../api';
import './EstimateComparison.css';

function EstimateComparison() {
  const location = useLocation();
  const navigate = useNavigate();
  const [estimates, setEstimates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [claimInfo, setClaimInfo] = useState(null);
  const [selectedEstimate, setSelectedEstimate] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Get claim_id from route state or query params
  const claimId = location.state?.claim_id || new URLSearchParams(location.search).get('claim_id');

  useEffect(() => {
    if (claimId) {
      fetchEstimatesForClaim();
    } else {
      setError('No claim ID provided');
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claimId]);

  const fetchEstimatesForClaim = async () => {
    try {
      setLoading(true);
      const data = await getEstimates(1, 100, { claim_id: claimId });

      if (data.estimates.length === 0) {
        setError('No estimates found for this claim');
        setEstimates([]);
      } else {
        setEstimates(data.estimates);
        // Store claim info from the first estimate
        if (data.estimates[0]) {
          setClaimInfo({
            claim_number: data.estimates[0].claim_number,
            insured_name: data.estimates[0].insured_name,
            vehicle_make: data.estimates[0].vehicle_make,
            vehicle_model: data.estimates[0].vehicle_model,
            vehicle_year: data.estimates[0].vehicle_year
          });
        }
      }
      setError('');
    } catch (err) {
      console.error('Error fetching estimates:', err);
      setError('Failed to fetch estimates. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (estimateId, estimateNumber) => {
    const confirmApprove = window.confirm(
      `Are you sure you want to APPROVE estimate ${estimateNumber}?\n\nThis will reject all other estimates for this claim.`
    );

    if (!confirmApprove) return;

    try {
      setActionLoading(true);
      await updateEstimateStatus(estimateId, 'Approved');

      // Reject all other estimates
      const otherEstimates = estimates.filter(est => est.estimate_id !== estimateId);
      for (const est of otherEstimates) {
        if (est.estimate_status !== 'Rejected') {
          await updateEstimateStatus(est.estimate_id, 'Rejected');
        }
      }

      alert(`Estimate ${estimateNumber} has been approved successfully!`);
      fetchEstimatesForClaim(); // Refresh
    } catch (err) {
      console.error('Error approving estimate:', err);
      alert('Failed to approve estimate. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (estimateId, estimateNumber) => {
    const reason = prompt(`Enter reason for rejecting estimate ${estimateNumber}:`);
    if (!reason) return;

    try {
      setActionLoading(true);
      await updateEstimateStatus(estimateId, 'Rejected');
      alert(`Estimate ${estimateNumber} has been rejected.`);
      fetchEstimatesForClaim(); // Refresh
    } catch (err) {
      console.error('Error rejecting estimate:', err);
      alert('Failed to reject estimate. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestRevision = async (estimateId, estimateNumber) => {
    const comments = prompt(`Enter revision comments for estimate ${estimateNumber}:`);
    if (!comments) return;

    try {
      setActionLoading(true);
      await updateEstimateStatus(estimateId, 'Revised');
      alert(`Revision requested for estimate ${estimateNumber}.`);
      fetchEstimatesForClaim(); // Refresh
    } catch (err) {
      console.error('Error requesting revision:', err);
      alert('Failed to request revision. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const getLowestEstimate = () => {
    if (estimates.length === 0) return null;
    return estimates.reduce((lowest, current) => {
      return (current.total_amount < lowest.total_amount) ? current : lowest;
    }, estimates[0]);
  };

  const getAverageCost = () => {
    if (estimates.length === 0) return 0;
    const total = estimates.reduce((sum, est) => sum + (est.total_amount || 0), 0);
    return total / estimates.length;
  };

  const getSavings = (estimateAmount) => {
    const average = getAverageCost();
    return average - estimateAmount;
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

  const getStatusColor = (status) => {
    const colors = {
      'Draft': 'status-draft',
      'Submitted': 'status-submitted',
      'Under Review': 'status-review',
      'Approved': 'status-approved',
      'Rejected': 'status-rejected',
      'Revised': 'status-revised'
    };
    return colors[status] || 'status-default';
  };

  const handleBack = () => {
    navigate('/claims');
  };

  if (loading) {
    return (
      <div className="comparison-container">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading estimates...</p>
        </div>
      </div>
    );
  }

  const lowestEstimate = getLowestEstimate();
  const averageCost = getAverageCost();

  return (
    <div className="comparison-container">
      <header className="comparison-header">
        <div className="header-content">
          <div className="header-left">
            <button onClick={handleBack} className="back-button">← Back to Claims</button>
            <h1>Estimate Comparison & Approval</h1>
          </div>
        </div>
      </header>

      <main className="comparison-main">
        {claimInfo && (
          <div className="claim-info-banner">
            <h2>Claim Information</h2>
            <div className="claim-info-grid">
              <div className="info-item">
                <strong>Claim Number:</strong> {claimInfo.claim_number}
              </div>
              <div className="info-item">
                <strong>Insured:</strong> {claimInfo.insured_name}
              </div>
              <div className="info-item">
                <strong>Vehicle:</strong> {claimInfo.vehicle_year} {claimInfo.vehicle_make} {claimInfo.vehicle_model}
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="alert alert-error">
            <span className="alert-icon">⚠</span>
            {error}
          </div>
        )}

        {!error && estimates.length > 0 && (
          <>
            <div className="ai-recommendation">
              <div className="ai-header">
                <span className="ai-icon">🤖</span>
                <h3>AI Recommendation</h3>
              </div>
              <div className="ai-content">
                <div className="recommendation-card">
                  <div className="recommendation-badge">RECOMMENDED</div>
                  <h4>Lowest Quote: {lowestEstimate?.estimate_number}</h4>
                  <div className="recommendation-details">
                    <div className="detail">
                      <strong>Total Amount:</strong>
                      <span className="amount-highlight">{formatCurrency(lowestEstimate?.total_amount)}</span>
                    </div>
                    <div className="detail">
                      <strong>Average Cost:</strong>
                      <span>{formatCurrency(averageCost)}</span>
                    </div>
                    <div className="detail">
                      <strong>Potential Savings:</strong>
                      <span className="savings">
                        {formatCurrency(Math.max(0, getSavings(lowestEstimate?.total_amount)))}
                        {getSavings(lowestEstimate?.total_amount) > 0 &&
                          ` (${((getSavings(lowestEstimate?.total_amount) / averageCost) * 100).toFixed(1)}%)`
                        }
                      </span>
                    </div>
                  </div>
                  <p className="recommendation-note">
                    💡 This estimate offers the best value among all submitted quotes.
                    {estimates.length > 1 && ` Compare with ${estimates.length - 1} other estimate${estimates.length > 2 ? 's' : ''} below.`}
                  </p>
                </div>
              </div>
            </div>

            <div className="estimates-comparison-grid">
              <h3 className="section-title">
                All Estimates ({estimates.length})
              </h3>

              <div className="comparison-cards">
                {estimates.map((estimate) => {
                  const isLowest = estimate.estimate_id === lowestEstimate?.estimate_id;
                  const savings = getSavings(estimate.total_amount);

                  return (
                    <div
                      key={estimate.estimate_id}
                      className={`comparison-card ${isLowest ? 'lowest-estimate' : ''} ${
                        selectedEstimate === estimate.estimate_id ? 'selected' : ''
                      }`}
                      onClick={() => setSelectedEstimate(estimate.estimate_id)}
                    >
                      {isLowest && <div className="best-value-badge">🏆 BEST VALUE</div>}

                      <div className="card-header">
                        <div>
                          <h4>#{estimate.estimate_number}</h4>
                          <span className={`status-badge ${getStatusColor(estimate.estimate_status)}`}>
                            {estimate.estimate_status || 'Draft'}
                          </span>
                        </div>
                        <div className="estimate-total">
                          {formatCurrency(estimate.total_amount)}
                        </div>
                      </div>

                      <div className="card-body">
                        <div className="cost-breakdown">
                          {estimate.damage_side && (
                            <div className="cost-item">
                              <span className="cost-label">Damage Side:</span>
                              <span className="cost-value">{estimate.damage_side}</span>
                            </div>
                          )}
                          {estimate.part_details && (
                            <div className="cost-item">
                              <span className="cost-label">Part Details:</span>
                              <span className="cost-value">{estimate.part_details}</span>
                            </div>
                          )}
                          <div className="cost-item">
                            <span className="cost-label">Parts Cost:</span>
                            <span className="cost-value">{formatCurrency(estimate.parts_cost)}</span>
                          </div>
                          <div className="cost-item">
                            <span className="cost-label">Labor Cost:</span>
                            <span className="cost-value">{formatCurrency(estimate.labor_cost)}</span>
                          </div>
                        </div>

                        {savings !== 0 && (
                          <div className={`savings-indicator ${savings > 0 ? 'positive' : 'negative'}`}>
                            {savings > 0 ? '↓' : '↑'} {Math.abs(savings).toFixed(3)} OMR vs. average
                            <br />
                            <small>
                              ({savings > 0 ? '-' : '+'}{((Math.abs(savings) / averageCost) * 100).toFixed(1)}%)
                            </small>
                          </div>
                        )}

                        <div className="estimate-meta">
                          <div className="meta-item">
                            <strong>Created:</strong> {formatDate(estimate.created_date)}
                          </div>
                          {estimate.notes && (
                            <div className="meta-item notes">
                              <strong>Notes:</strong> {estimate.notes}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="card-footer">
                        {estimate.estimate_status !== 'Approved' && estimate.estimate_status !== 'Rejected' && (
                          <div className="action-buttons">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleApprove(estimate.estimate_id, estimate.estimate_number);
                              }}
                              className="btn btn-approve"
                              disabled={actionLoading}
                            >
                              ✓ Approve
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRequestRevision(estimate.estimate_id, estimate.estimate_number);
                              }}
                              className="btn btn-revision"
                              disabled={actionLoading}
                            >
                              ↻ Request Revision
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleReject(estimate.estimate_id, estimate.estimate_number);
                              }}
                              className="btn btn-reject"
                              disabled={actionLoading}
                            >
                              ✗ Reject
                            </button>
                          </div>
                        )}
                        {estimate.estimate_status === 'Approved' && (
                          <div className="approved-banner">
                            ✓ This estimate has been approved
                          </div>
                        )}
                        {estimate.estimate_status === 'Rejected' && (
                          <div className="rejected-banner">
                            ✗ This estimate has been rejected
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {!error && estimates.length === 0 && (
          <div className="empty-state">
            <p>No estimates found for this claim.</p>
            <button onClick={handleBack} className="btn-primary">
              Back to Claims
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export default EstimateComparison;
