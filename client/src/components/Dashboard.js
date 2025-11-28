import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTables } from '../api';
import Layout from './Layout';
import './Dashboard.css';

function Dashboard() {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const username = localStorage.getItem('username') || 'User';
  const userRole = localStorage.getItem('userRole') || 'user';

  useEffect(() => {
    // Check if user is authenticated
    const isAuthenticated = localStorage.getItem('isAuthenticated');
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    // Fetch tables data only for admin users
    if (userRole === 'admin') {
      fetchTables();
    } else {
      setLoading(false);
    }
  }, [navigate, userRole]);

  const fetchTables = async () => {
    try {
      setLoading(true);
      const data = await getTables();
      setTables(data);
      setError('');
    } catch (err) {
      setError('Failed to fetch database tables. Please ensure the server is running.');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('username');
    localStorage.removeItem('email');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userId');
    localStorage.removeItem('garageId');
    localStorage.removeItem('dbRole');
    navigate('/login');
  };

  const handleTableClick = (schema, tableName) => {
    navigate(`/table/${schema}/${tableName}`);
  };

  return (
    <Layout>
      <div className="dashboard-container">
          <header className="dashboard-header">
            <div className="header-content">
              <h1>Dashboard</h1>
              <p className="header-subtitle">Welcome back, {username}!</p>
            </div>
          </header>

          <main className="dashboard-main">
        <div className="quick-access">
          <h2>Quick Access</h2>
          <div className="quick-access-grid">
            <div className="quick-access-card" onClick={() => navigate('/claims')}>
              <h3>Claims</h3>
              <p>View and manage insurance claims</p>
            </div>
            <div className="quick-access-card" onClick={() => navigate('/estimates')}>
              <h3>Estimates</h3>
              <p>Create and submit repair estimates</p>
            </div>
            <div className="quick-access-card" onClick={() => navigate('/invoices')}>
              <h3>Invoices</h3>
              <p>Generate and manage invoices</p>
            </div>
          </div>
        </div>

        {userRole === 'admin' && (
          <div className="dashboard-content">
            <div className="section-header">
              <h2>Database Tables</h2>
              <button onClick={fetchTables} className="refresh-button">
                Refresh
              </button>
            </div>

            {loading && (
              <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading database tables...</p>
              </div>
            )}

            {error && (
              <div className="error-container">
                <p className="error-text">{error}</p>
                <button onClick={fetchTables} className="retry-button">
                  Retry
                </button>
              </div>
            )}

            {!loading && !error && tables.length === 0 && (
              <div className="empty-state">
                <p>No tables found in the database.</p>
              </div>
            )}

            {!loading && !error && tables.length > 0 && (
              <div className="tables-grid">
                {tables.map((table, index) => (
                  <div
                    key={index}
                    className="table-card"
                    onClick={() => handleTableClick(table.schema, table.name)}
                  >
                    <div className="table-card-header">
                      <h3>{table.name}</h3>
                      <span className="schema-badge">{table.schema}</span>
                    </div>
                    <div className="table-card-body">
                      <div className="table-stat">
                        <span className="stat-label">Total Rows:</span>
                        <span className="stat-value">{table.rows.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
          </main>
      </div>
    </Layout>
  );
}

export default Dashboard;
