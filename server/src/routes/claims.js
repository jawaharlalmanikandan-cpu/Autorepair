const express = require('express');
const router = express.Router();
const multer = require('multer');
const xlsx = require('xlsx');
const { getPool } = require('../config/db');

// Configure multer for Excel file uploads
const upload = multer({
    storage: multer.memoryStorage(),
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
            file.mimetype === 'application/vnd.ms-excel') {
            cb(null, true);
        } else {
            cb(new Error('Only Excel files are allowed'));
        }
    }
});

// Get all claims with pagination
router.get('/', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 20;
        const offset = (page - 1) * pageSize;
        const status = req.query.status; // Filter by status if provided

        const pool = await getPool();

        // Build query based on filters
        let whereClause = '';
        if (status) {
            whereClause = `WHERE claim_status = '${status}'`;
        }

        // Get total count
        const countResult = await pool.request()
            .query(`SELECT COUNT(*) AS total FROM dbo.claims ${whereClause}`);
        const totalCount = countResult.recordset[0].total;

        // Get paginated claims
        const claimsResult = await pool.request().query(`
            SELECT * FROM dbo.claims
            ${whereClause}
            ORDER BY createdAt DESC
            OFFSET ${offset} ROWS
            FETCH NEXT ${pageSize} ROWS ONLY
        `);

        res.json({
            claims: claimsResult.recordset,
            pagination: {
                page,
                pageSize,
                totalRecords: totalCount,
                totalPages: Math.ceil(totalCount / pageSize)
            }
        });
    } catch (err) {
        console.error('Error fetching claims:', err);
        res.status(500).json({ error: err.message });
    }
});

// Get single claim by ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const pool = await getPool();

        const result = await pool.request().query(`
            SELECT * FROM dbo.claims WHERE claim_id = ${id}
        `);

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Claim not found' });
        }

        res.json(result.recordset[0]);
    } catch (err) {
        console.error('Error fetching claim:', err);
        res.status(500).json({ error: err.message });
    }
});

// Create new claim
router.post('/', async (req, res) => {
    try {
        const {
            policy_number,
            insured_name,
            vehicle_make,
            vehicle_model,
            vehicle_year,
            vehicle_plate,
            accident_date,
            claim_amount,
            garage_id
        } = req.body;

        // Validation
        if (!insured_name || !vehicle_make || !vehicle_model) {
            return res.status(400).json({ error: 'Required fields: insured_name, vehicle_make, vehicle_model' });
        }

        // Validate claim amount
        if (claim_amount && claim_amount > 50000) {
            return res.status(400).json({ error: 'Claim amount cannot exceed OMR 50,000' });
        }

        // Validate accident date
        if (accident_date) {
            const accidentDateObj = new Date(accident_date);
            const today = new Date();
            if (accidentDateObj > today) {
                return res.status(400).json({ error: 'Accident date cannot be in the future' });
            }

            const twoYearsAgo = new Date();
            twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
            if (accidentDateObj < twoYearsAgo) {
                return res.status(400).json({ error: 'Accident date cannot be more than 2 years old' });
            }
        }

        const pool = await getPool();

        // Generate claim number (CLM-YYYYMMDD-XXXX)
        const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        const claimNumber = `CLM-${dateStr}-${randomNum}`;

        // Insert new claim
        const result = await pool.request()
            .input('claim_number', claimNumber)
            .input('policy_number', policy_number || null)
            .input('insured_name', insured_name)
            .input('vehicle_make', vehicle_make)
            .input('vehicle_model', vehicle_model)
            .input('vehicle_year', vehicle_year || null)
            .input('vehicle_plate', vehicle_plate || null)
            .input('accident_date', accident_date || null)
            .input('claim_status', 'Open')
            .input('claim_amount', claim_amount || null)
            .input('garage_id', garage_id || null)
            .query(`
                INSERT INTO dbo.claims (
                    claim_number, policy_number, insured_name, vehicle_make, vehicle_model,
                    vehicle_year, vehicle_plate, accident_date, claim_status, claim_amount,
                    garage_id, createdAt, updatedAt
                )
                OUTPUT INSERTED.*
                VALUES (
                    @claim_number, @policy_number, @insured_name, @vehicle_make, @vehicle_model,
                    @vehicle_year, @vehicle_plate, @accident_date, @claim_status, @claim_amount,
                    @garage_id, SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET()
                )
            `);

        res.status(201).json({
            message: 'Claim created successfully',
            claim: result.recordset[0]
        });
    } catch (err) {
        console.error('Error creating claim:', err);
        res.status(500).json({ error: err.message });
    }
});

// Bulk upload claims from Excel
router.post('/upload', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        // Parse Excel file
        const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const data = xlsx.utils.sheet_to_json(sheet);

        if (data.length === 0) {
            return res.status(400).json({ error: 'Excel file is empty' });
        }

        const pool = await getPool();
        const results = {
            success: 0,
            failed: 0,
            errors: []
        };

        // Process each row
        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            try {
                // Generate claim number
                const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
                const randomNum = Math.floor(1000 + Math.random() * 9000);
                const claimNumber = `CLM-${dateStr}-${randomNum}`;

                await pool.request()
                    .input('claim_number', claimNumber)
                    .input('policy_number', row.policy_number || row.PolicyNumber || null)
                    .input('insured_name', row.insured_name || row.InsuredName || null)
                    .input('vehicle_make', row.vehicle_make || row.VehicleMake || null)
                    .input('vehicle_model', row.vehicle_model || row.VehicleModel || null)
                    .input('vehicle_year', row.vehicle_year || row.VehicleYear || null)
                    .input('vehicle_plate', row.vehicle_plate || row.VehiclePlate || null)
                    .input('accident_date', row.accident_date || row.AccidentDate || null)
                    .input('claim_amount', row.claim_amount || row.ClaimAmount || null)
                    .input('garage_id', row.garage_id || row.GarageId || null)
                    .query(`
                        INSERT INTO dbo.claims (
                            claim_number, policy_number, insured_name, vehicle_make, vehicle_model,
                            vehicle_year, vehicle_plate, accident_date, claim_status, claim_amount,
                            garage_id, createdAt, updatedAt
                        )
                        VALUES (
                            @claim_number, @policy_number, @insured_name, @vehicle_make, @vehicle_model,
                            @vehicle_year, @vehicle_plate, @accident_date, 'Open', @claim_amount,
                            @garage_id, SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET()
                        )
                    `);

                results.success++;
            } catch (err) {
                results.failed++;
                results.errors.push({
                    row: i + 2, // Excel row number (header is row 1)
                    error: err.message
                });
            }
        }

        res.json({
            message: 'Upload completed',
            total: data.length,
            success: results.success,
            failed: results.failed,
            errors: results.errors
        });
    } catch (err) {
        console.error('Error uploading claims:', err);
        res.status(500).json({ error: err.message });
    }
});

// External API endpoint for claim submission (for integration with core systems)
router.post('/external/submit', async (req, res) => {
    try {
        const {
            external_system_id,
            policy_number,
            insured_name,
            vehicle_make,
            vehicle_model,
            vehicle_year,
            vehicle_plate,
            accident_date,
            claim_amount,
            garage_id
        } = req.body;

        // Validation
        if (!insured_name || !vehicle_make || !vehicle_model) {
            return res.status(400).json({
                success: false,
                error: 'Required fields: insured_name, vehicle_make, vehicle_model'
            });
        }

        // Validate claim amount
        if (claim_amount && claim_amount > 50000) {
            return res.status(400).json({
                success: false,
                error: 'Claim amount cannot exceed OMR 50,000'
            });
        }

        // Validate accident date
        if (accident_date) {
            const accidentDateObj = new Date(accident_date);
            const today = new Date();
            if (accidentDateObj > today) {
                return res.status(400).json({
                    success: false,
                    error: 'Accident date cannot be in the future'
                });
            }

            const twoYearsAgo = new Date();
            twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
            if (accidentDateObj < twoYearsAgo) {
                return res.status(400).json({
                    success: false,
                    error: 'Accident date cannot be more than 2 years old'
                });
            }
        }

        const pool = await getPool();

        // Generate claim number
        const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        const claimNumber = `CLM-${dateStr}-${randomNum}`;

        // Insert new claim
        const result = await pool.request()
            .input('claim_number', claimNumber)
            .input('policy_number', policy_number || null)
            .input('insured_name', insured_name)
            .input('vehicle_make', vehicle_make)
            .input('vehicle_model', vehicle_model)
            .input('vehicle_year', vehicle_year || null)
            .input('vehicle_plate', vehicle_plate || null)
            .input('accident_date', accident_date || null)
            .input('claim_status', 'Open')
            .input('claim_amount', claim_amount || null)
            .input('garage_id', garage_id || null)
            .query(`
                INSERT INTO dbo.claims (
                    claim_number, policy_number, insured_name, vehicle_make, vehicle_model,
                    vehicle_year, vehicle_plate, accident_date, claim_status, claim_amount,
                    garage_id, createdAt, updatedAt
                )
                OUTPUT INSERTED.*
                VALUES (
                    @claim_number, @policy_number, @insured_name, @vehicle_make, @vehicle_model,
                    @vehicle_year, @vehicle_plate, @accident_date, @claim_status, @claim_amount,
                    @garage_id, SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET()
                )
            `);

        res.status(201).json({
            success: true,
            message: 'Claim submitted successfully',
            claim_number: claimNumber,
            claim_id: result.recordset[0].claim_id,
            external_system_id: external_system_id || null
        });
    } catch (err) {
        console.error('Error submitting external claim:', err);
        res.status(500).json({
            success: false,
            error: err.message
        });
    }
});

// Update claim status
router.patch('/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!status) {
            return res.status(400).json({ error: 'Status is required' });
        }

        const pool = await getPool();

        await pool.request().query(`
            UPDATE dbo.claims
            SET claim_status = '${status}', updatedAt = SYSDATETIMEOFFSET()
            WHERE claim_id = ${id}
        `);

        res.json({ message: 'Claim status updated successfully', status });
    } catch (err) {
        console.error('Error updating claim status:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
