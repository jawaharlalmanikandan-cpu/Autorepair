const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const { getPool } = require('../config/db');
const Tesseract = require('tesseract.js');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../../uploads/estimate-attachments');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: async (req, file, cb) => {
        try {
            const { line_item_id } = req.body;
            const timestamp = Date.now();
            const ext = path.extname(file.originalname);
            const filename = `line_item_${line_item_id}_${timestamp}${ext}`;
            cb(null, filename);
        } catch (error) {
            cb(error);
        }
    }
});

// File filter to accept images and PDFs
const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|bmp|webp|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype) || file.mimetype === 'application/pdf';

    if (extname && mimetype) {
        cb(null, true);
    } else {
        cb(new Error('Only image files and PDFs are allowed'));
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    }
});

// GET /api/estimate-line-items/estimate/:estimate_id - Get all line items for an estimate
router.get('/estimate/:estimate_id', async (req, res) => {
    try {
        const { estimate_id } = req.params;
        const pool = await getPool();

        const result = await pool.request()
            .input('estimate_id', estimate_id)
            .query(`
                SELECT * FROM dbo.estimate_line_items
                WHERE estimate_id = @estimate_id
                ORDER BY line_item_id ASC
            `);

        res.json({
            line_items: result.recordset,
            count: result.recordset.length
        });
    } catch (error) {
        console.error('Error fetching line items:', error);
        res.status(500).json({ error: 'Failed to fetch line items' });
    }
});

// POST /api/estimate-line-items - Create a new line item
router.post('/', async (req, res) => {
    try {
        const {
            estimate_id,
            item_type,
            item_description,
            quantity,
            unit_price,
            notes,
            created_by
        } = req.body;

        if (!estimate_id || !item_type || !item_description || !unit_price) {
            return res.status(400).json({
                error: 'Missing required fields: estimate_id, item_type, item_description, unit_price'
            });
        }

        if (!['part', 'labor', 'other'].includes(item_type)) {
            return res.status(400).json({ error: 'item_type must be one of: part, labor, other' });
        }

        const qty = parseFloat(quantity) || 1;
        const price = parseFloat(unit_price);
        const total = qty * price;

        const pool = await getPool();

        const result = await pool.request()
            .input('estimate_id', estimate_id)
            .input('item_type', item_type)
            .input('item_description', item_description)
            .input('quantity', qty)
            .input('unit_price', price)
            .input('total_price', total)
            .input('notes', notes || null)
            .input('created_by', created_by || null)
            .input('modified_by', created_by || null)
            .query(`
                INSERT INTO dbo.estimate_line_items
                (estimate_id, item_type, item_description, quantity, unit_price, total_price, notes, created_by, modified_by, createdAt, updatedAt)
                OUTPUT INSERTED.*
                VALUES
                (@estimate_id, @item_type, @item_description, @quantity, @unit_price, @total_price, @notes, @created_by, @modified_by, SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET())
            `);

        res.status(201).json({
            message: 'Line item created successfully',
            line_item: result.recordset[0]
        });
    } catch (error) {
        console.error('Error creating line item:', error);
        res.status(500).json({ error: 'Failed to create line item', details: error.message });
    }
});

// PUT /api/estimate-line-items/:line_item_id - Update a line item
router.put('/:line_item_id', async (req, res) => {
    try {
        const { line_item_id } = req.params;
        const { item_type, item_description, quantity, unit_price, notes, modified_by } = req.body;

        if (!['part', 'labor', 'other'].includes(item_type)) {
            return res.status(400).json({ error: 'item_type must be one of: part, labor, other' });
        }

        const qty = parseFloat(quantity) || 1;
        const price = parseFloat(unit_price);
        const total = qty * price;

        const pool = await getPool();

        const result = await pool.request()
            .input('line_item_id', line_item_id)
            .input('item_type', item_type)
            .input('item_description', item_description)
            .input('quantity', qty)
            .input('unit_price', price)
            .input('total_price', total)
            .input('notes', notes || null)
            .input('modified_by', modified_by || null)
            .query(`
                UPDATE dbo.estimate_line_items
                SET item_type = @item_type,
                    item_description = @item_description,
                    quantity = @quantity,
                    unit_price = @unit_price,
                    total_price = @total_price,
                    notes = @notes,
                    modified_by = @modified_by,
                    updatedAt = SYSDATETIMEOFFSET()
                OUTPUT INSERTED.*
                WHERE line_item_id = @line_item_id
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Line item not found' });
        }

        res.json({
            message: 'Line item updated successfully',
            line_item: result.recordset[0]
        });
    } catch (error) {
        console.error('Error updating line item:', error);
        res.status(500).json({ error: 'Failed to update line item' });
    }
});

// DELETE /api/estimate-line-items/:line_item_id - Delete a line item
router.delete('/:line_item_id', async (req, res) => {
    try {
        const { line_item_id } = req.params;
        const pool = await getPool();

        // Get all attachments first
        const attachmentsResult = await pool.request()
            .input('line_item_id', line_item_id)
            .query('SELECT * FROM dbo.estimate_line_item_attachments WHERE line_item_id = @line_item_id');

        // Delete attachment files from filesystem
        for (const attachment of attachmentsResult.recordset) {
            if (fs.existsSync(attachment.attachment_path)) {
                fs.unlinkSync(attachment.attachment_path);
            }
        }

        // Delete line item (cascade will delete attachments from DB)
        await pool.request()
            .input('line_item_id', line_item_id)
            .query('DELETE FROM dbo.estimate_line_items WHERE line_item_id = @line_item_id');

        res.json({ message: 'Line item deleted successfully' });
    } catch (error) {
        console.error('Error deleting line item:', error);
        res.status(500).json({ error: 'Failed to delete line item' });
    }
});

// POST /api/estimate-line-items/:line_item_id/attachments - Upload attachment
router.post('/:line_item_id/attachments', upload.single('attachment'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No attachment file provided' });
        }

        const { line_item_id } = req.params;
        const { attachment_name, notes, created_by } = req.body;

        const pool = await getPool();

        // Calculate file size in KB
        const fileSizeKb = Math.round(req.file.size / 1024);

        // Insert attachment record
        const result = await pool.request()
            .input('line_item_id', line_item_id)
            .input('attachment_name', attachment_name || req.file.originalname)
            .input('attachment_filename', req.file.filename)
            .input('attachment_path', req.file.path)
            .input('file_size_kb', fileSizeKb)
            .input('created_by', created_by || null)
            .input('modified_by', created_by || null)
            .input('notes', notes || null)
            .query(`
                INSERT INTO dbo.estimate_line_item_attachments
                (line_item_id, attachment_name, attachment_filename, attachment_path, file_size_kb, created_by, modified_by, notes, uploaded_date, createdAt, updatedAt)
                OUTPUT INSERTED.*
                VALUES
                (@line_item_id, @attachment_name, @attachment_filename, @attachment_path, @file_size_kb, @created_by, @modified_by, @notes, SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET())
            `);

        const attachment = result.recordset[0];

        // Process OCR if it's an image
        if (req.file.mimetype.startsWith('image/')) {
            processOCR(attachment.attachment_id, req.file.path);
        }

        res.status(201).json({
            message: 'Attachment uploaded successfully',
            attachment: attachment
        });
    } catch (error) {
        console.error('Error uploading attachment:', error);

        // Delete uploaded file if database insertion fails
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        res.status(500).json({ error: 'Failed to upload attachment', details: error.message });
    }
});

// Process OCR in background
async function processOCR(attachmentId, filePath) {
    try {
        const { data: { text } } = await Tesseract.recognize(filePath, 'eng', {
            logger: info => console.log('OCR Progress:', info)
        });

        const pool = await getPool();
        await pool.request()
            .input('attachment_id', attachmentId)
            .input('ocr_text', text)
            .query(`
                UPDATE dbo.estimate_line_item_attachments
                SET ocr_text = @ocr_text,
                    ocr_processed = 1,
                    updatedAt = SYSDATETIMEOFFSET()
                WHERE attachment_id = @attachment_id
            `);

        console.log(`OCR completed for attachment ${attachmentId}`);
    } catch (error) {
        console.error(`OCR processing failed for attachment ${attachmentId}:`, error);
    }
}

// GET /api/estimate-line-items/:line_item_id/attachments - Get all attachments for a line item
router.get('/:line_item_id/attachments', async (req, res) => {
    try {
        const { line_item_id } = req.params;
        const pool = await getPool();

        const result = await pool.request()
            .input('line_item_id', line_item_id)
            .query(`
                SELECT * FROM dbo.estimate_line_item_attachments
                WHERE line_item_id = @line_item_id
                ORDER BY uploaded_date DESC
            `);

        res.json({
            attachments: result.recordset,
            count: result.recordset.length
        });
    } catch (error) {
        console.error('Error fetching attachments:', error);
        res.status(500).json({ error: 'Failed to fetch attachments' });
    }
});

// GET /api/estimate-line-items/attachments/:attachment_id - Get a specific attachment file
router.get('/attachments/:attachment_id', async (req, res) => {
    try {
        const { attachment_id } = req.params;
        const pool = await getPool();

        const result = await pool.request()
            .input('attachment_id', attachment_id)
            .query('SELECT * FROM dbo.estimate_line_item_attachments WHERE attachment_id = @attachment_id');

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Attachment not found' });
        }

        const attachment = result.recordset[0];

        // Send the actual file
        if (fs.existsSync(attachment.attachment_path)) {
            res.sendFile(attachment.attachment_path);
        } else {
            res.status(404).json({ error: 'Attachment file not found on server' });
        }
    } catch (error) {
        console.error('Error fetching attachment:', error);
        res.status(500).json({ error: 'Failed to fetch attachment' });
    }
});

// DELETE /api/estimate-line-items/attachments/:attachment_id - Delete an attachment
router.delete('/attachments/:attachment_id', async (req, res) => {
    try {
        const { attachment_id } = req.params;
        const pool = await getPool();

        // Get attachment record first
        const attachmentResult = await pool.request()
            .input('attachment_id', attachment_id)
            .query('SELECT * FROM dbo.estimate_line_item_attachments WHERE attachment_id = @attachment_id');

        if (attachmentResult.recordset.length === 0) {
            return res.status(404).json({ error: 'Attachment not found' });
        }

        const attachment = attachmentResult.recordset[0];

        // Delete from database
        await pool.request()
            .input('attachment_id', attachment_id)
            .query('DELETE FROM dbo.estimate_line_item_attachments WHERE attachment_id = @attachment_id');

        // Delete file from filesystem
        if (fs.existsSync(attachment.attachment_path)) {
            fs.unlinkSync(attachment.attachment_path);
        }

        res.json({ message: 'Attachment deleted successfully' });
    } catch (error) {
        console.error('Error deleting attachment:', error);
        res.status(500).json({ error: 'Failed to delete attachment' });
    }
});

module.exports = router;
