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

// Claim Images API
export const uploadClaimImage = async (claim_id, file, event_type, image_name = '', notes = '', created_by = null) => {
    try {
        const formData = new FormData();
        formData.append('image', file);
        formData.append('claim_id', claim_id);
        formData.append('event_type', event_type);
        if (image_name) formData.append('image_name', image_name);
        if (notes) formData.append('notes', notes);
        if (created_by) formData.append('created_by', created_by);

        const response = await axios.post(`${API_URL}/claim-images`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        return response.data;
    } catch (error) {
        console.error('Error uploading claim image:', error);
        throw error;
    }
};

export const getClaimImages = async (claim_id, event_type = null) => {
    try {
        const params = event_type ? { event_type } : {};
        const response = await axios.get(`${API_URL}/claim-images/claim/${claim_id}`, { params });
        return response.data;
    } catch (error) {
        console.error('Error fetching claim images:', error);
        throw error;
    }
};

export const deleteClaimImage = async (image_id) => {
    try {
        const response = await axios.delete(`${API_URL}/claim-images/${image_id}`);
        return response.data;
    } catch (error) {
        console.error('Error deleting claim image:', error);
        throw error;
    }
};

// Estimate Line Items API
export const getLineItems = async (estimate_id) => {
    try {
        const response = await axios.get(`${API_URL}/estimate-line-items/estimate/${estimate_id}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching line items:', error);
        throw error;
    }
};

export const createLineItem = async (lineItemData) => {
    try {
        const response = await axios.post(`${API_URL}/estimate-line-items`, lineItemData);
        return response.data;
    } catch (error) {
        console.error('Error creating line item:', error);
        throw error;
    }
};

export const updateLineItem = async (line_item_id, lineItemData) => {
    try {
        const response = await axios.put(`${API_URL}/estimate-line-items/${line_item_id}`, lineItemData);
        return response.data;
    } catch (error) {
        console.error('Error updating line item:', error);
        throw error;
    }
};

export const deleteLineItem = async (line_item_id) => {
    try {
        const response = await axios.delete(`${API_URL}/estimate-line-items/${line_item_id}`);
        return response.data;
    } catch (error) {
        console.error('Error deleting line item:', error);
        throw error;
    }
};

// Line Item Attachments API
export const uploadLineItemAttachment = async (line_item_id, file, attachment_name = '', notes = '', created_by = null) => {
    try {
        const formData = new FormData();
        formData.append('attachment', file);
        formData.append('line_item_id', line_item_id);
        if (attachment_name) formData.append('attachment_name', attachment_name);
        if (notes) formData.append('notes', notes);
        if (created_by) formData.append('created_by', created_by);

        const response = await axios.post(`${API_URL}/estimate-line-items/${line_item_id}/attachments`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        return response.data;
    } catch (error) {
        console.error('Error uploading line item attachment:', error);
        throw error;
    }
};

export const getLineItemAttachments = async (line_item_id) => {
    try {
        const response = await axios.get(`${API_URL}/estimate-line-items/${line_item_id}/attachments`);
        return response.data;
    } catch (error) {
        console.error('Error fetching line item attachments:', error);
        throw error;
    }
};

export const deleteLineItemAttachment = async (attachment_id) => {
    try {
        const response = await axios.delete(`${API_URL}/estimate-line-items/attachments/${attachment_id}`);
        return response.data;
    } catch (error) {
        console.error('Error deleting line item attachment:', error);
        throw error;
    }
};
