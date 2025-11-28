import React from 'react';
import Sidebar from './Sidebar';
import './Sidebar.css';

function Layout({ children }) {
  return (
    <div className="layout-with-sidebar">
      <Sidebar />
      <div className="main-content">
        {children}
      </div>
    </div>
  );
}

export default Layout;
