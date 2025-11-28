const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const { getPool } = require('../config/db');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../../uploads/claim-images');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer storage with custom filename
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: async (req, file, cb) => {
        try {
            const { claim_id, event_type } = req.body;

            if (!claim_id) {
                return cb(new Error('claim_id is required'));
            }

            const pool = await getPool();

            // Get claim number
            const claimResult = await pool.request()
                .input('claim_id', claim_id)
                .query('SELECT claim_number FROM dbo.claims WHERE claim_id = @claim_id');

            if (!claimResult.recordset || claimResult.recordset.length === 0) {
                return cb(new Error('Claim not found'));
            }

            const claimNumber = claimResult.recordset[0].claim_number.replace(/[^a-zA-Z0-9]/g, '_');

            // Get count of existing images for this claim to generate sequence number
            const countResult = await pool.request()
                .input('claim_id', claim_id)
                .query('SELECT COUNT(*) as count FROM dbo.claim_images WHERE claim_id = @claim_id');

            const sequence = (countResult.recordset[0].count + 1).toString().padStart(2, '0');

            // Format date as ddmmyyyy
            const now = new Date();
            const day = now.getDate().toString().padStart(2, '0');
            const month = (now.getMonth() + 1).toString().padStart(2, '0');
            const year = now.getFullYear();
            const dateStr = `${day}${month}${year}`;

            // Get file extension
            const ext = path.extname(file.originalname);

            // Generate filename: claimno_ddmmyyyy_01.jpg
            const filename = `${claimNumber}_${dateStr}_${sequence}${ext}`;

            cb(null, filename);
        } catch (error) {
            cb(error);
        }
    }
});

// File filter to accept only images
const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|bmp|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (extname && mimetype) {
        cb(null, true);
    } else {
        cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, bmp, webp)'));
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    }
});

// POST /api/claim-images - Upload a claim image
router.post('/', upload.single('image'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No image file provided' });
        }

        const { claim_id, event_type, image_name, notes, created_by } = req.body;

        if (!claim_id) {
            // Delete uploaded file if claim_id missing
            fs.unlinkSync(req.file.path);
            return res.status(400).json({ error: 'claim_id is required' });
        }

        if (!event_type || !['initial', 'follow-up', 'final'].includes(event_type)) {
            fs.unlinkSync(req.file.path);
            return res.status(400).json({ error: 'event_type must be one of: initial, follow-up, final' });
        }

        const pool = await poolPromise;

        // Calculate file size in KB
        const fileSizeKb = Math.round(req.file.size / 1024);

        // Insert image record into database
        const result = await pool.request()
            .input('claim_id', claim_id)
            .input('event_type', event_type)
            .input('image_name', image_name || req.file.originalname)
            .input('image_filename', req.file.filename)
            .input('image_path', req.file.path)
            .input('file_size_kb', fileSizeKb)
            .input('created_by', created_by || null)
            .input('modified_by', created_by || null)
            .input('notes', notes || null)
            .query(`
                INSERT INTO dbo.claim_images
                (claim_id, event_type, image_name, image_filename, image_path, file_size_kb, created_by, modified_by, notes, uploaded_date, createdAt, updatedAt)
                OUTPUT INSERTED.*
                VALUES
                (@claim_id, @event_type, @image_name, @image_filename, @image_path, @file_size_kb, @created_by, @modified_by, @notes, SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET())
            `);

        res.status(201).json({
            message: 'Image uploaded successfully',
            image: result.recordset[0]
        });
    } catch (error) {
        console.error('Error uploading claim image:', error);

        // Delete uploaded file if database insertion fails
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        res.status(500).json({ error: 'Failed to upload image', details: error.message });
    }
});

// GET /api/claim-images/claim/:claim_id - Get all images for a claim
router.get('/claim/:claim_id', async (req, res) => {
    try {
        const { claim_id } = req.params;
        const { event_type } = req.query;

        const pool = await poolPromise;
        let query = 'SELECT * FROM dbo.claim_images WHERE claim_id = @claim_id';

        if (event_type) {
            query += ' AND event_type = @event_type';
        }

        query += ' ORDER BY uploaded_date DESC';

        const request = pool.request().input('claim_id', claim_id);

        if (event_type) {
            request.input('event_type', event_type);
        }

        const result = await request.query(query);

        res.json({
            images: result.recordset,
            count: result.recordset.length
        });
    } catch (error) {
        console.error('Error fetching claim images:', error);
        res.status(500).json({ error: 'Failed to fetch claim images' });
    }
});

// GET /api/claim-images/:image_id - Get a specific image
router.get('/:image_id', async (req, res) => {
    try {
        const { image_id } = req.params;

        const pool = await poolPromise;
        const result = await pool.request()
            .input('image_id', image_id)
            .query('SELECT * FROM dbo.claim_images WHERE image_id = @image_id');

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Image not found' });
        }

        const imageRecord = result.recordset[0];

        // Send the actual image file
        if (fs.existsSync(imageRecord.image_path)) {
            res.sendFile(imageRecord.image_path);
        } else {
            res.status(404).json({ error: 'Image file not found on server' });
        }
    } catch (error) {
        console.error('Error fetching image:', error);
        res.status(500).json({ error: 'Failed to fetch image' });
    }
});

// DELETE /api/claim-images/:image_id - Delete an image
router.delete('/:image_id', async (req, res) => {
    try {
        const { image_id } = req.params;

        const pool = await poolPromise;

        // Get image record first
        const imageResult = await pool.request()
            .input('image_id', image_id)
            .query('SELECT * FROM dbo.claim_images WHERE image_id = @image_id');

        if (imageResult.recordset.length === 0) {
            return res.status(404).json({ error: 'Image not found' });
        }

        const imageRecord = imageResult.recordset[0];

        // Delete from database
        await pool.request()
            .input('image_id', image_id)
            .query('DELETE FROM dbo.claim_images WHERE image_id = @image_id');

        // Delete file from filesystem
        if (fs.existsSync(imageRecord.image_path)) {
            fs.unlinkSync(imageRecord.image_path);
        }

        res.json({ message: 'Image deleted successfully' });
    } catch (error) {
        console.error('Error deleting image:', error);
        res.status(500).json({ error: 'Failed to delete image' });
    }
});

module.exports = router;
