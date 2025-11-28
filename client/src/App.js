import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import TableView from './components/TableView';
import Claims from './components/Claims';
import NewClaim from './components/NewClaim';
import Estimates from './components/Estimates';
import NewEstimate from './components/NewEstimate';
import EstimateComparison from './components/EstimateComparison';
import Invoices from './components/Invoices';
import NewInvoice from './components/NewInvoice';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/claims" element={<Claims />} />
          <Route path="/claims/new" element={<NewClaim />} />
          <Route path="/estimates" element={<Estimates />} />
          <Route path="/estimates/new" element={<NewEstimate />} />
          <Route path="/estimates/compare" element={<EstimateComparison />} />
          <Route path="/invoices" element={<Invoices />} />
          <Route path="/invoices/new" element={<NewInvoice />} />
          <Route path="/table/:schema/:tableName" element={<TableView />} />
          <Route path="/" element={<Navigate to="/login" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
