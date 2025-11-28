import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './Sidebar.css';

function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    navigate('/');
  };

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed);
  };

  return (
    <div className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      <button className="sidebar-toggle" onClick={toggleSidebar} title={isCollapsed ? 'Expand menu' : 'Collapse menu'}>
        {isCollapsed ? '☰' : '✕'}
      </button>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <span className="logo-icon">🔧</span>
          <h2 className="sidebar-title">AutoRepair</h2>
        </div>
        <div className="sidebar-user">
          <div className="user-avatar">{user.username?.[0]?.toUpperCase() || 'U'}</div>
          <div className="user-info">
            <p className="user-name">{user.username}</p>
            <p className="user-role">{user.role}</p>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <button
          className={`sidebar-item ${isActive('/dashboard') ? 'active' : ''}`}
          onClick={() => navigate('/dashboard')}
        >
          <span className="sidebar-icon">📊</span>
          <span className="sidebar-label">Dashboard</span>
        </button>

        <button
          className={`sidebar-item ${isActive('/claims') ? 'active' : ''}`}
          onClick={() => navigate('/claims')}
        >
          <span className="sidebar-icon">📋</span>
          <span className="sidebar-label">Claims</span>
        </button>

        <button
          className={`sidebar-item ${isActive('/estimates') ? 'active' : ''}`}
          onClick={() => navigate('/estimates')}
        >
          <span className="sidebar-icon">💰</span>
          <span className="sidebar-label">Estimates</span>
        </button>

        <button
          className={`sidebar-item ${isActive('/invoices') ? 'active' : ''}`}
          onClick={() => navigate('/invoices')}
        >
          <span className="sidebar-icon">🧾</span>
          <span className="sidebar-label">Invoices</span>
        </button>

        {user.role === 'Admin' && (
          <button
            className={`sidebar-item ${isActive('/users') ? 'active' : ''}`}
            onClick={() => navigate('/users')}
          >
            <span className="sidebar-icon">👥</span>
            <span className="sidebar-label">Users</span>
          </button>
        )}
      </nav>

      <div className="sidebar-footer">
        <button className="sidebar-item logout-button" onClick={handleLogout}>
          <span className="sidebar-icon">🚪</span>
          <span className="sidebar-label">Logout</span>
        </button>
      </div>
    </div>
  );
}

export default Sidebar;
