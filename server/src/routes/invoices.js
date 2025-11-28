const express = require('express');
const router = express.Router();
const { getPool } = require('../config/db');

// Get all invoices
router.get('/', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 20;
        const offset = (page - 1) * pageSize;
        const status = req.query.status;
        const claimId = req.query.claim_id;

        const pool = await getPool();

        // Build where clause
        let conditions = [];
        if (status) conditions.push(`i.invoice_status = '${status}'`);
        if (claimId) conditions.push(`i.claim_id = ${claimId}`);
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        // Get total count
        const countResult = await pool.request()
            .query(`SELECT COUNT(*) AS total FROM dbo.invoices i ${whereClause}`);
        const totalCount = countResult.recordset[0].total;

        // Get invoices with related data
        const result = await pool.request().query(`
            SELECT i.*,
                   c.claim_number, c.insured_name, c.vehicle_make, c.vehicle_model,
                   e.estimate_number, e.total_cost as estimate_total
            FROM dbo.invoices i
            LEFT JOIN dbo.claims c ON i.claim_id = c.claim_id
            LEFT JOIN dbo.estimates e ON i.estimate_id = e.estimate_id
            ${whereClause}
            ORDER BY i.createdAt DESC
            OFFSET ${offset} ROWS
            FETCH NEXT ${pageSize} ROWS ONLY
        `);

        res.json({
            invoices: result.recordset,
            pagination: {
                page,
                pageSize,
                totalRecords: totalCount,
                totalPages: Math.ceil(totalCount / pageSize)
            }
        });
    } catch (err) {
        console.error('Error fetching invoices:', err);
        res.status(500).json({ error: err.message });
    }
});

// Get single invoice
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const pool = await getPool();

        const result = await pool.request().query(`
            SELECT i.*,
                   c.claim_number, c.insured_name, c.vehicle_make, c.vehicle_model, c.vehicle_year,
                   e.estimate_number, e.parts_cost, e.labor_cost, e.total_cost as estimate_total
            FROM dbo.invoices i
            LEFT JOIN dbo.claims c ON i.claim_id = c.claim_id
            LEFT JOIN dbo.estimates e ON i.estimate_id = e.estimate_id
            WHERE i.invoice_id = ${id}
        `);

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Invoice not found' });
        }

        res.json(result.recordset[0]);
    } catch (err) {
        console.error('Error fetching invoice:', err);
        res.status(500).json({ error: err.message });
    }
});

// Create new invoice
router.post('/', async (req, res) => {
    try {
        const { claim_id, estimate_id, invoice_amount, notes, created_by_user_id } = req.body;

        // Validation
        if (!claim_id || !estimate_id || !invoice_amount) {
            return res.status(400).json({ error: 'Missing required fields: claim_id, estimate_id, invoice_amount' });
        }

        // Validate invoice amount
        const amount = parseFloat(invoice_amount);
        if (isNaN(amount) || amount <= 0) {
            return res.status(400).json({ error: 'Invoice amount must be a valid positive number' });
        }

        if (amount > 100000) {
            return res.status(400).json({ error: 'Invoice amount cannot exceed OMR 100,000' });
        }

        const pool = await getPool();

        // Verify estimate exists and is approved
        const estimateCheck = await pool.request()
            .input('estimate_id', estimate_id)
            .query('SELECT estimate_id, estimate_status, total_cost, claim_id FROM dbo.estimates WHERE estimate_id = @estimate_id');

        if (estimateCheck.recordset.length === 0) {
            return res.status(404).json({ error: 'Estimate not found' });
        }

        const estimate = estimateCheck.recordset[0];
        if (estimate.estimate_status !== 'Approved') {
            return res.status(400).json({
                error: `Cannot create invoice for estimate with status "${estimate.estimate_status}". Only Approved estimates can have invoices.`
            });
        }

        // Check if invoice already exists for this estimate
        const existingInvoice = await pool.request()
            .input('estimate_id', estimate_id)
            .query('SELECT invoice_id, invoice_number FROM dbo.invoices WHERE estimate_id = @estimate_id');

        if (existingInvoice.recordset.length > 0) {
            return res.status(400).json({
                error: `An invoice already exists for this estimate: ${existingInvoice.recordset[0].invoice_number}`
            });
        }

        // Generate invoice number (INV-YYYYMMDD-XXXX format)
        const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        const invoiceNumber = `INV-${dateStr}-${randomNum}`;

        // Calculate due date (30 days from now)
        const issueDate = new Date();
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 30);

        // Insert new invoice using parameterized query
        const result = await pool.request()
            .input('invoice_number', invoiceNumber)
            .input('claim_id', claim_id)
            .input('estimate_id', estimate_id)
            .input('invoice_amount', amount)
            .input('invoice_status', 'Draft')
            .input('created_by_user_id', created_by_user_id || null)
            .query(`
                INSERT INTO dbo.invoices
                (invoice_number, claim_id, estimate_id, invoice_amount, invoice_status, created_by_user_id, createdAt, updatedAt)
                OUTPUT INSERTED.*
                VALUES
                (@invoice_number, @claim_id, @estimate_id, @invoice_amount,
                 @invoice_status, @created_by_user_id,
                 SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET())
            `);

        res.status(201).json(result.recordset[0]);
    } catch (err) {
        console.error('Error creating invoice:', err);
        res.status(500).json({ error: err.message });
    }
});

// Update invoice status
router.patch('/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!status) {
            return res.status(400).json({ error: 'Status is required' });
        }

        const pool = await getPool();

        await pool.request().query(`
            UPDATE dbo.invoices
            SET invoice_status = '${status}', updatedAt = SYSDATETIMEOFFSET()
            WHERE invoice_id = ${id}
        `);

        res.json({ message: 'Invoice status updated successfully', status });
    } catch (err) {
        console.error('Error updating invoice status:', err);
        res.status(500).json({ error: err.message });
    }
});

// Mark invoice as paid
router.patch('/:id/pay', async (req, res) => {
    try {
        const { id } = req.params;
        const { payment_method } = req.body;

        const pool = await getPool();

        await pool.request().query(`
            UPDATE dbo.invoices
            SET invoice_status = 'Paid',
                payment_date = SYSDATETIMEOFFSET(),
                payment_method = ${payment_method ? `'${payment_method}'` : 'NULL'},
                updatedAt = SYSDATETIMEOFFSET()
            WHERE invoice_id = ${id}
        `);

        res.json({ message: 'Invoice marked as paid successfully' });
    } catch (err) {
        console.error('Error marking invoice as paid:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
