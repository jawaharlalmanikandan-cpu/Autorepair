import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// Authentication API
export const login = async (email, password) => {
    try {
        const response = await axios.post(`${API_URL}/auth/login`, { email, password });
        return response.data;
    } catch (error) {
        console.error('Error during login:', error);
        throw error;
    }
};

export const getTables = async () => {
    try {
        const response = await axios.get(`${API_URL}/tables`);
        return response.data;
    } catch (error) {
        console.error('Error fetching tables:', error);
        throw error;
    }
};

export const getTableData = async (schema, tableName, page = 1, pageSize = 50) => {
    try {
        const response = await axios.get(`${API_URL}/tables/${schema}/${tableName}`, {
            params: { page, pageSize }
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching table data:', error);
        throw error;
    }
};

// Claims API
export const getClaims = async (page = 1, pageSize = 20, status = null) => {
    try {
        const params = { page, pageSize };
        if (status) params.status = status;
        const response = await axios.get(`${API_URL}/claims`, { params });
        return response.data;
    } catch (error) {
        console.error('Error fetching claims:', error);
        throw error;
    }
};

export const getClaim = async (id) => {
    try {
        const response = await axios.get(`${API_URL}/claims/${id}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching claim:', error);
        throw error;
    }
};

export const createClaim = async (claimData) => {
    try {
        const response = await axios.post(`${API_URL}/claims`, claimData);
        return response.data;
    } catch (error) {
        console.error('Error creating claim:', error);
        throw error;
    }
};

export const uploadClaimsExcel = async (file) => {
    try {
        const formData = new FormData();
        formData.append('file', file);
        const response = await axios.post(`${API_URL}/claims/upload`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        return response.data;
    } catch (error) {
        console.error('Error uploading claims:', error);
        throw error;
    }
};

export const updateClaimStatus = async (id, status) => {
    try {
        const response = await axios.patch(`${API_URL}/claims/${id}/status`, { status });
        return response.data;
    } catch (error) {
        console.error('Error updating claim status:', error);
        throw error;
    }
};

// Estimates API
export const getEstimates = async (page = 1, pageSize = 20, filters = {}) => {
    try {
        const params = { page, pageSize, ...filters };
        const response = await axios.get(`${API_URL}/estimates`, { params });
        return response.data;
    } catch (error) {
        console.error('Error fetching estimates:', error);
        throw error;
    }
};

export const getEstimate = async (id) => {
    try {
        const response = await axios.get(`${API_URL}/estimates/${id}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching estimate:', error);
        throw error;
    }
};

export const createEstimate = async (estimateData) => {
    try {
        const response = await axios.post(`${API_URL}/estimates`, estimateData);
        return response.data;
    } catch (error) {
        console.error('Error creating estimate:', error);
        throw error;
    }
};

export const updateEstimateStatus = async (id, status) => {
    try {
        const response = await axios.patch(`${API_URL}/estimates/${id}/status`, { status });
        return response.data;
    } catch (error) {
        console.error('Error updating estimate status:', error);
        throw error;
    }
};

// Invoices API
export const getInvoices = async (page = 1, pageSize = 20, filters = {}) => {
    try {
        const params = { page, pageSize, ...filters };
        const response = await axios.get(`${API_URL}/invoices`, { params });
        return response.data;
    } catch (error) {
        console.error('Error fetching invoices:', error);
        throw error;
    }
};

export const getInvoice = async (id) => {
    try {
        const response = await axios.get(`${API_URL}/invoices/${id}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching invoice:', error);
        throw error;
    }
};

export const createInvoice = async (invoiceData) => {
    try {
        const response = await axios.post(`${API_URL}/invoices`, invoiceData);
        return response.data;
    } catch (error) {
        console.error('Error creating invoice:', error);
        throw error;
    }
};

export const updateInvoiceStatus = async (id, status) => {
    try {
        const response = await axios.patch(`${API_URL}/invoices/${id}/status`, { status });
        return response.data;
    } catch (error) {
        console.error('Error updating invoice status:', error);
        throw error;
    }
};

export const markInvoicePaid = async (id, paymentMethod) => {
    try {
        const response = await axios.patch(`${API_URL}/invoices/${id}/pay`, { payment_method: paymentMethod });
        return response.data;
    } catch (error) {
        console.error('Error marking invoice as paid:', error);
        throw error;
    }
};
