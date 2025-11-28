import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getTableData } from '../api';
import Layout from './Layout';
import './TableView.css';

function TableView() {
  const { schema, tableName } = useParams();
  const navigate = useNavigate();
  const [tableData, setTableData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  useEffect(() => {
    fetchTableData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schema, tableName, currentPage, pageSize]);

  const fetchTableData = async () => {
    try {
      setLoading(true);
      const data = await getTableData(schema, tableName, currentPage, pageSize);
      setTableData(data);
      setError('');
    } catch (err) {
      setError('Failed to fetch table data. Please try again.');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= tableData.pagination.totalPages) {
      setCurrentPage(newPage);
    }
  };

  const handlePageSizeChange = (e) => {
    setPageSize(parseInt(e.target.value));
    setCurrentPage(1);
  };

  const exportToCSV = () => {
    if (!tableData || !tableData.data || tableData.data.length === 0) {
      alert('No data to export');
      return;
    }

    // Get all column names from the first row
    const columns = Object.keys(tableData.data[0]);

    // Create CSV header
    const csvHeader = columns.join(',');

    // Create CSV rows
    const csvRows = tableData.data.map(row => {
      return columns.map(col => {
        let value = row[col];
        // Handle null/undefined
        if (value === null || value === undefined) {
          value = '';
        }
        // Escape quotes and wrap in quotes if contains comma or newline
        value = String(value).replace(/"/g, '""');
        if (value.includes(',') || value.includes('\n') || value.includes('"')) {
          value = `"${value}"`;
        }
        return value;
      }).join(',');
    });

    // Combine header and rows
    const csvContent = [csvHeader, ...csvRows].join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${schema}_${tableName}_page${currentPage}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBack = () => {
    navigate('/dashboard');
  };

  if (loading) {
    return (
      <div className="table-view-container">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading table data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="table-view-container">
        <div className="error-container">
          <p className="error-text">{error}</p>
          <button onClick={fetchTableData} className="retry-button">
            Retry
          </button>
          <button onClick={handleBack} className="back-button">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="table-view-container">
      <header className="table-view-header">
        <div className="header-content">
          <div className="header-left">
            <button onClick={handleBack} className="back-button">
              ← Back
            </button>
            <div className="table-title">
              <h1>{tableName}</h1>
              <span className="schema-label">{schema}</span>
            </div>
          </div>
          <button onClick={exportToCSV} className="export-button">
            Export CSV
          </button>
        </div>
      </header>

      <main className="table-view-main">
        <div className="table-controls">
          <div className="control-group">
            <label>Rows per page:</label>
            <select value={pageSize} onChange={handlePageSizeChange}>
              <option value="25">25</option>
              <option value="50">50</option>
              <option value="100">100</option>
              <option value="200">200</option>
            </select>
          </div>
          <div className="table-stats">
            Showing {((currentPage - 1) * pageSize) + 1} - {Math.min(currentPage * pageSize, tableData.pagination.totalRows)} of {tableData.pagination.totalRows} rows
          </div>
        </div>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                {tableData.columns.map((col, index) => (
                  <th key={index}>
                    <div className="th-content">
                      <span className="col-name">{col.COLUMN_NAME}</span>
                      <span className="col-type">{col.DATA_TYPE}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableData.data.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {tableData.columns.map((col, colIndex) => (
                    <td key={colIndex}>
                      {row[col.COLUMN_NAME] !== null && row[col.COLUMN_NAME] !== undefined
                        ? String(row[col.COLUMN_NAME])
                        : <span className="null-value">NULL</span>
                      }
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="pagination-controls">
          <button
            onClick={() => handlePageChange(1)}
            disabled={currentPage === 1}
            className="page-button"
          >
            First
          </button>
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="page-button"
          >
            Previous
          </button>
          <div className="page-info">
            Page {currentPage} of {tableData.pagination.totalPages}
          </div>
          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === tableData.pagination.totalPages}
            className="page-button"
          >
            Next
          </button>
          <button
            onClick={() => handlePageChange(tableData.pagination.totalPages)}
            disabled={currentPage === tableData.pagination.totalPages}
            className="page-button"
          >
            Last
          </button>
        </div>
      </main>
    </div>
  );
}

export default TableView;
