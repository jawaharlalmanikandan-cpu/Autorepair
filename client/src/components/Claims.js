import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getClaims, updateClaimStatus } from '../api';
import Layout from './Layout';
import './Claims.css';

function Claims() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [pagination, setPagination] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchClaims();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, statusFilter, pageSize]);

  const fetchClaims = async () => {
    try {
      setLoading(true);
      const data = await getClaims(currentPage, pageSize, statusFilter || null);
      setClaims(data.claims);
      setPagination(data.pagination);
      setError('');
    } catch (err) {
      setError('Failed to fetch claims. Please ensure the server is running.');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (claimId, newStatus) => {
    try {
      await updateClaimStatus(claimId, newStatus);
      fetchClaims(); // Refresh the list
    } catch (err) {
      alert('Failed to update claim status');
      console.error('Error:', err);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      'Open': 'status-open',
      'In Progress': 'status-progress',
      'Completed': 'status-completed',
      'Rejected': 'status-rejected',
      'Pending': 'status-pending'
    };
    return colors[status] || 'status-default';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-OM', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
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

  const handleBack = () => {
    navigate('/dashboard');
  };

  if (loading) {
    return (
      <Layout>
        <div className="claims-container">
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Loading claims...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="claims-container">
      <header className="claims-header">
        <div className="header-content">
          <h1>Claims Management</h1>
          <button onClick={() => navigate('/claims/new')} className="new-claim-button">
            + New Claim
          </button>
        </div>
      </header>

      <main className="claims-main">
        <div className="claims-controls">
          <div className="filter-group">
            <label>Filter by Status:</label>
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}>
              <option value="">All Claims</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Rejected">Rejected</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
          <div className="filter-group">
            <label>Items per page:</label>
            <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}>
              <option value="5">5</option>
              <option value="10">10</option>
              <option value="20">20</option>
              <option value="50">50</option>
              <option value="100">100</option>
            </select>
          </div>
          <div className="claims-stats">
            {pagination && `Showing ${claims.length} of ${pagination.totalRecords} claims`}
          </div>
        </div>

        {error && (
          <div className="error-container">
            <p className="error-text">{error}</p>
            <button onClick={fetchClaims} className="retry-button">Retry</button>
          </div>
        )}

        {!loading && !error && claims.length === 0 && (
          <div className="empty-state">
            <p>No claims found.</p>
          </div>
        )}

        {!loading && !error && claims.length > 0 && (
          <div className="claims-grid">
            {claims.map((claim) => (
              <div key={claim.claim_id} className="claim-card">
                <div className="claim-card-header">
                  <div>
                    <h3>#{claim.claim_number}</h3>
                    <span className={`status-badge ${getStatusColor(claim.claim_status)}`}>
                      {claim.claim_status || 'Unknown'}
                    </span>
                  </div>
                  <div className="claim-amount">{formatCurrency(claim.claim_amount)}</div>
                </div>

                <div className="claim-card-body">
                  <div className="claim-detail">
                    <strong>Insured:</strong> {claim.insured_name || 'N/A'}
                  </div>
                  <div className="claim-detail">
                    <strong>Vehicle:</strong> {claim.vehicle_year} {claim.vehicle_make} {claim.vehicle_model}
                  </div>
                  <div className="claim-detail">
                    <strong>Plate:</strong> {claim.vehicle_plate || 'N/A'}
                  </div>
                  <div className="claim-detail">
                    <strong>Accident Date:</strong> {formatDate(claim.accident_date)}
                  </div>
                  <div className="claim-detail">
                    <strong>Policy:</strong> {claim.policy_number || 'N/A'}
                  </div>
                </div>

                <div className="claim-card-footer">
                  <div className="footer-actions">
                    <label>Update Status:</label>
                    <select
                      value={claim.claim_status || ''}
                      onChange={(e) => handleStatusChange(claim.claim_id, e.target.value)}
                      className="status-select"
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                      <option value="Rejected">Rejected</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </div>
                  <button
                    onClick={() => navigate('/estimates/compare', { state: { claim_id: claim.claim_id } })}
                    className="view-estimates-button"
                  >
                    📊 View Estimates
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="pagination-controls">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="page-button"
            >
              First
            </button>
            <button
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
              className="page-button"
            >
              Previous
            </button>
            <div className="page-info">
              Page {currentPage} of {pagination.totalPages}
            </div>
            <button
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === pagination.totalPages}
              className="page-button"
            >
              Next
            </button>
            <button
              onClick={() => setCurrentPage(pagination.totalPages)}
              disabled={currentPage === pagination.totalPages}
              className="page-button"
            >
              Last
            </button>
          </div>
        )}
      </main>
    </div>
    </Layout>
  );
}

export default Claims;
