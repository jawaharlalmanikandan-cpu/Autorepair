import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getInvoices, updateInvoiceStatus, markInvoicePaid } from '../api';
import Layout from './Layout';
import './Invoices.css';

function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [pagination, setPagination] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchInvoices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, statusFilter, pageSize]);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const filters = {};
      if (statusFilter) filters.status = statusFilter;
      const data = await getInvoices(currentPage, pageSize, filters);
      setInvoices(data.invoices);
      setPagination(data.pagination);
      setError('');
    } catch (err) {
      setError('Failed to fetch invoices. Please ensure the server is running.');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (invoiceId, newStatus) => {
    try {
      await updateInvoiceStatus(invoiceId, newStatus);
      fetchInvoices(); // Refresh the list
    } catch (err) {
      alert('Failed to update invoice status');
      console.error('Error:', err);
    }
  };

  const handleMarkPaid = async (invoiceId) => {
    const paymentMethod = prompt('Enter payment method (e.g., Cash, Check, Credit Card):');
    if (!paymentMethod) return;

    try {
      await markInvoicePaid(invoiceId, paymentMethod);
      fetchInvoices(); // Refresh the list
    } catch (err) {
      alert('Failed to mark invoice as paid');
      console.error('Error:', err);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      'Draft': 'status-draft',
      'Sent': 'status-sent',
      'Paid': 'status-paid',
      'Overdue': 'status-overdue',
      'Cancelled': 'status-cancelled'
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
        <div className="invoices-container">
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Loading invoices...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="invoices-container">
      <header className="invoices-header">
        <div className="header-content">
          <h1>Invoices Management</h1>
          <button onClick={() => navigate('/invoices/new')} className="new-invoice-button">
            + New Invoice
          </button>
        </div>
      </header>

      <main className="invoices-main">
        <div className="invoices-controls">
          <div className="filter-group">
            <label>Filter by Status:</label>
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}>
              <option value="">All Invoices</option>
              <option value="Draft">Draft</option>
              <option value="Sent">Sent</option>
              <option value="Paid">Paid</option>
              <option value="Overdue">Overdue</option>
              <option value="Cancelled">Cancelled</option>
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
          <div className="invoices-stats">
            {pagination && `Showing ${invoices.length} of ${pagination.totalRecords} invoices`}
          </div>
        </div>

        {error && (
          <div className="error-container">
            <p className="error-text">{error}</p>
            <button onClick={fetchInvoices} className="retry-button">Retry</button>
          </div>
        )}

        {!loading && !error && invoices.length === 0 && (
          <div className="empty-state">
            <p>No invoices found.</p>
          </div>
        )}

        {!loading && !error && invoices.length > 0 && (
          <div className="invoices-grid">
            {invoices.map((invoice) => (
              <div key={invoice.invoice_id} className="invoice-card">
                <div className="invoice-card-header">
                  <div>
                    <h3>#{invoice.invoice_number}</h3>
                    <span className={`status-badge ${getStatusColor(invoice.invoice_status)}`}>
                      {invoice.invoice_status || 'Unknown'}
                    </span>
                  </div>
                  <div className="invoice-amount">{formatCurrency(invoice.invoice_amount || invoice.total_amount)}</div>
                </div>

                <div className="invoice-card-body">
                  <div className="invoice-detail">
                    <strong>Estimate:</strong> {invoice.estimate_number || 'N/A'}
                  </div>
                  <div className="invoice-detail">
                    <strong>Claim:</strong> {invoice.claim_number || 'N/A'}
                  </div>
                  <div className="invoice-detail">
                    <strong>Vehicle:</strong> {invoice.vehicle_year} {invoice.vehicle_make} {invoice.vehicle_model}
                  </div>
                  <div className="invoice-detail">
                    <strong>Issue Date:</strong> {formatDate(invoice.issue_date)}
                  </div>
                  <div className="invoice-detail">
                    <strong>Due Date:</strong> {formatDate(invoice.due_date)}
                  </div>
                  {invoice.payment_date && (
                    <div className="invoice-detail">
                      <strong>Payment Date:</strong> {formatDate(invoice.payment_date)}
                    </div>
                  )}
                  {invoice.payment_method && (
                    <div className="invoice-detail">
                      <strong>Payment Method:</strong> {invoice.payment_method}
                    </div>
                  )}
                  {invoice.notes && (
                    <div className="invoice-detail">
                      <strong>Notes:</strong> {invoice.notes}
                    </div>
                  )}
                </div>

                <div className="invoice-card-footer">
                  <div className="footer-actions">
                    <label>Update Status:</label>
                    <select
                      value={invoice.invoice_status || ''}
                      onChange={(e) => handleStatusChange(invoice.invoice_id, e.target.value)}
                      className="status-select"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Sent">Sent</option>
                      <option value="Paid">Paid</option>
                      <option value="Overdue">Overdue</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                  {invoice.invoice_status !== 'Paid' && (
                    <button
                      onClick={() => handleMarkPaid(invoice.invoice_id)}
                      className="mark-paid-button"
                    >
                      Mark as Paid
                    </button>
                  )}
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

export default Invoices;
