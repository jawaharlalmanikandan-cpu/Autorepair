import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getEstimates, updateEstimateStatus } from '../api';
import Layout from './Layout';
import './Estimates.css';

function Estimates() {
  const [estimates, setEstimates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [pagination, setPagination] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchEstimates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, statusFilter, pageSize]);

  const fetchEstimates = async () => {
    try {
      setLoading(true);
      const filters = {};
      if (statusFilter) filters.status = statusFilter;
      const data = await getEstimates(currentPage, pageSize, filters);
      setEstimates(data.estimates);
      setPagination(data.pagination);
      setError('');
    } catch (err) {
      setError('Failed to fetch estimates. Please ensure the server is running.');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (estimateId, newStatus) => {
    try {
      await updateEstimateStatus(estimateId, newStatus);
      fetchEstimates(); // Refresh the list
    } catch (err) {
      alert('Failed to update estimate status');
      console.error('Error:', err);
    }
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
        <div className="estimates-container">
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Loading estimates...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="estimates-container">
      <header className="estimates-header">
        <div className="header-content">
          <h1>Estimates Management</h1>
          <button onClick={() => navigate('/estimates/new')} className="new-estimate-button">
            + New Estimate
          </button>
        </div>
      </header>

      <main className="estimates-main">
        <div className="estimates-controls">
          <div className="filter-group">
            <label>Filter by Status:</label>
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}>
              <option value="">All Estimates</option>
              <option value="Draft">Draft</option>
              <option value="Submitted">Submitted</option>
              <option value="Under Review">Under Review</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Revised">Revised</option>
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
          <div className="estimates-stats">
            {pagination && `Showing ${estimates.length} of ${pagination.totalRecords} estimates`}
          </div>
        </div>

        {error && (
          <div className="error-container">
            <p className="error-text">{error}</p>
            <button onClick={fetchEstimates} className="retry-button">Retry</button>
          </div>
        )}

        {!loading && !error && estimates.length === 0 && (
          <div className="empty-state">
            <p>No estimates found.</p>
          </div>
        )}

        {!loading && !error && estimates.length > 0 && (
          <div className="estimates-grid">
            {estimates.map((estimate) => (
              <div key={estimate.estimate_id} className="estimate-card">
                <div className="estimate-card-header">
                  <div>
                    <h3>#{estimate.estimate_number}</h3>
                    <span className={`status-badge ${getStatusColor(estimate.estimate_status)}`}>
                      {estimate.estimate_status || 'Unknown'}
                    </span>
                  </div>
                  <div className="estimate-amount">{formatCurrency(estimate.total_cost || estimate.total_amount)}</div>
                </div>

                <div className="estimate-card-body">
                  <div className="estimate-detail">
                    <strong>Claim:</strong> {estimate.claim_number || 'N/A'}
                  </div>
                  <div className="estimate-detail">
                    <strong>Vehicle:</strong> {estimate.vehicle_year} {estimate.vehicle_make} {estimate.vehicle_model}
                  </div>
                  <div className="estimate-detail">
                    <strong>Parts:</strong> {formatCurrency(estimate.parts_cost)}
                  </div>
                  <div className="estimate-detail">
                    <strong>Labor:</strong> {formatCurrency(estimate.labor_cost)}
                  </div>
                  <div className="estimate-detail">
                    <strong>Created:</strong> {formatDate(estimate.created_date)}
                  </div>
                  {estimate.notes && (
                    <div className="estimate-detail">
                      <strong>Notes:</strong> {estimate.notes}
                    </div>
                  )}
                </div>

                <div className="estimate-card-footer">
                  <label>Update Status:</label>
                  <select
                    value={estimate.estimate_status || ''}
                    onChange={(e) => handleStatusChange(estimate.estimate_id, e.target.value)}
                    className="status-select"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Submitted">Submitted</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                    <option value="Revised">Revised</option>
                  </select>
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

export default Estimates;
