const express = require('express');
const router = express.Router();
const { getPool } = require('../config/db');

// Get all estimates with optional claim_id filter
router.get('/', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 20;
        const offset = (page - 1) * pageSize;
        const claimId = req.query.claim_id;
        const status = req.query.status;

        const pool = await getPool();

        // Build where clause
        let conditions = [];
        if (claimId) conditions.push(`e.claim_id = ${claimId}`);
        if (status) conditions.push(`e.estimate_status = '${status}'`);
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        // Get total count
        const countResult = await pool.request()
            .query(`SELECT COUNT(*) AS total FROM dbo.estimates e ${whereClause}`);
        const totalCount = countResult.recordset[0].total;

        // Get estimates with claim details
        const result = await pool.request().query(`
            SELECT e.*,
                   c.claim_number, c.insured_name, c.vehicle_make, c.vehicle_model, c.vehicle_year
            FROM dbo.estimates e
            INNER JOIN dbo.claims c ON e.claim_id = c.claim_id
            ${whereClause}
            ORDER BY e.createdAt DESC
            OFFSET ${offset} ROWS
            FETCH NEXT ${pageSize} ROWS ONLY
        `);

        res.json({
            estimates: result.recordset,
            pagination: {
                page,
                pageSize,
                totalRecords: totalCount,
                totalPages: Math.ceil(totalCount / pageSize)
            }
        });
    } catch (err) {
        console.error('Error fetching estimates:', err);
        res.status(500).json({ error: err.message });
    }
});

// Get single estimate
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const pool = await getPool();

        const result = await pool.request().query(`
            SELECT e.*,
                   c.claim_number, c.insured_name, c.vehicle_make, c.vehicle_model, c.vehicle_year
            FROM dbo.estimates e
            INNER JOIN dbo.claims c ON e.claim_id = c.claim_id
            WHERE e.estimate_id = ${id}
        `);

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Estimate not found' });
        }

        res.json(result.recordset[0]);
    } catch (err) {
        console.error('Error fetching estimate:', err);
        res.status(500).json({ error: err.message });
    }
});

// Create new estimate
router.post('/', async (req, res) => {
    try {
        const { claim_id, parts_cost, labor_cost, notes, created_by_user_id, damage_side, part_details } = req.body;

        // Validation
        if (!claim_id || parts_cost === undefined || labor_cost === undefined) {
            return res.status(400).json({ error: 'Missing required fields: claim_id, parts_cost, labor_cost' });
        }

        // Validate parts_cost
        const partsCost = parseFloat(parts_cost);
        if (isNaN(partsCost) || partsCost < 0) {
            return res.status(400).json({ error: 'Parts cost must be a valid number greater than or equal to 0' });
        }

        // Validate labor_cost
        const laborCost = parseFloat(labor_cost);
        if (isNaN(laborCost) || laborCost < 0) {
            return res.status(400).json({ error: 'Labor cost must be a valid number greater than or equal to 0' });
        }

        const totalCost = partsCost + laborCost;

        // Validate total cost
        if (totalCost === 0) {
            return res.status(400).json({ error: 'Total estimate cost must be greater than 0' });
        }

        if (totalCost > 100000) {
            return res.status(400).json({ error: 'Total estimate cost cannot exceed OMR 100,000' });
        }

        // Generate estimate number (EST-YYYYMMDD-XXXX format)
        const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        const estimateNumber = `EST-${dateStr}-${randomNum}`;

        const pool = await getPool();

        // Verify claim exists and is in valid status
        const claimCheck = await pool.request()
            .input('claim_id', claim_id)
            .query('SELECT claim_id, claim_status, claim_amount FROM dbo.claims WHERE claim_id = @claim_id');

        if (claimCheck.recordset.length === 0) {
            return res.status(404).json({ error: 'Claim not found' });
        }

        const claim = claimCheck.recordset[0];
        // Allow estimates for any claim (garage can create estimates for all claims)

        // Insert new estimate using parameterized query
        const result = await pool.request()
            .input('estimate_number', estimateNumber)
            .input('claim_id', claim_id)
            .input('parts_cost', partsCost)
            .input('labor_cost', laborCost)
            .input('total_cost', totalCost)
            .input('estimate_status', 'Draft')
            .input('notes', notes || null)
            .input('created_by_user_id', created_by_user_id || null)
            .input('damage_side', damage_side || null)
            .input('part_details', part_details || null)
            .query(`
                INSERT INTO dbo.estimates
                (estimate_number, claim_id, parts_cost, labor_cost, total_cost, estimate_status, notes, created_by_user_id, damage_side, part_details, createdAt, updatedAt)
                OUTPUT INSERTED.*
                VALUES
                (@estimate_number, @claim_id, @parts_cost, @labor_cost, @total_cost,
                 @estimate_status, @notes, @created_by_user_id, @damage_side, @part_details,
                 SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET())
            `);

        res.status(201).json(result.recordset[0]);
    } catch (err) {
        console.error('Error creating estimate:', err);
        res.status(500).json({ error: err.message });
    }
});

// Update estimate status
router.patch('/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!status) {
            return res.status(400).json({ error: 'Status is required' });
        }

        const pool = await getPool();

        await pool.request().query(`
            UPDATE dbo.estimates
            SET estimate_status = '${status}', updatedAt = SYSDATETIMEOFFSET()
            WHERE estimate_id = ${id}
        `);

        res.json({ message: 'Estimate status updated successfully', status });
    } catch (err) {
        console.error('Error updating estimate status:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
