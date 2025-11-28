const express = require('express');
const router = express.Router();
const { getPool } = require('../config/db');

// Helper to get row count for a table
async function getRowCount(fullTableName) {
    const pool = await getPool();
    const result = await pool.request()
        .query(`SELECT COUNT(*) AS cnt FROM ${fullTableName}`);
    return result.recordset[0].cnt;
}

router.get('/tables', async (req, res) => {
    try {
        const pool = await getPool();
        const tablesResult = await pool.request()
            .query(`SELECT TABLE_SCHEMA, TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE='BASE TABLE'`);
        const tables = tablesResult.recordset;
        const stats = [];
        for (const t of tables) {
            const fullName = `${t.TABLE_SCHEMA}.${t.TABLE_NAME}`;
            const count = await getRowCount(fullName);
            stats.push({ schema: t.TABLE_SCHEMA, name: t.TABLE_NAME, rows: count });
        }
        res.json(stats);
    } catch (err) {
        console.error('Error fetching tables:', err);
        res.status(500).json({ error: err.message });
    }
});

// Get data from a specific table with pagination
router.get('/tables/:schema/:tableName', async (req, res) => {
    try {
        const { schema, tableName } = req.params;
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 50;
        const offset = (page - 1) * pageSize;

        const fullTableName = `${schema}.${tableName}`;
        const pool = await getPool();

        // Get total count
        const totalCount = await getRowCount(fullTableName);

        // Get paginated data
        const dataResult = await pool.request()
            .query(`SELECT * FROM ${fullTableName} ORDER BY (SELECT NULL) OFFSET ${offset} ROWS FETCH NEXT ${pageSize} ROWS ONLY`);

        // Get column information
        const columnsResult = await pool.request()
            .query(`SELECT COLUMN_NAME, DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = '${schema}' AND TABLE_NAME = '${tableName}' ORDER BY ORDINAL_POSITION`);

        res.json({
            schema,
            tableName,
            columns: columnsResult.recordset,
            data: dataResult.recordset,
            pagination: {
                page,
                pageSize,
                totalRows: totalCount,
                totalPages: Math.ceil(totalCount / pageSize)
            }
        });
    } catch (err) {
        console.error('Error fetching table data:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
