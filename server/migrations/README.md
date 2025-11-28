# Database Migration Instructions

## Migration: Add Damage Side and Part Details to Estimates

### Overview
This migration adds two new columns to the `estimates` table:
1. **damage_side** - To store the location of damage (e.g., Front, Rear, Left Side, etc.)
2. **part_details** - To store detailed information about damaged parts

### Prerequisites
- SQL Server Management Studio (SSMS) or Azure Data Studio
- Access to the AutoRepairDB database
- Appropriate permissions to alter tables

### How to Run the Migration

#### Option 1: Using SQL Server Management Studio (SSMS)
1. Open SQL Server Management Studio
2. Connect to your SQL Server instance
3. Open the file `add_estimate_fields.sql` from this directory
4. Ensure you're connected to the correct database (AutoRepairDB)
5. Click "Execute" or press F5 to run the script
6. Verify the output shows "Migration completed successfully"

#### Option 2: Using Azure Data Studio
1. Open Azure Data Studio
2. Connect to your SQL Server instance
3. Click "File" > "Open File" and select `add_estimate_fields.sql`
4. Click "Run" or press F5 to execute the script
5. Check the Messages pane for confirmation

#### Option 3: Using Command Line (sqlcmd)
```bash
sqlcmd -S your_server_name -d AutoRepairDB -i add_estimate_fields.sql
```

### Verification
After running the migration, verify the columns were added:

```sql
USE AutoRepairDB;
GO

SELECT
    COLUMN_NAME,
    DATA_TYPE,
    CHARACTER_MAXIMUM_LENGTH,
    IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = 'estimates'
    AND COLUMN_NAME IN ('damage_side', 'part_details');
GO
```

You should see both columns listed with:
- `damage_side`: NVARCHAR(100), NULL
- `part_details`: NVARCHAR(MAX), NULL

### Rollback (if needed)
If you need to remove these columns:

```sql
USE AutoRepairDB;
GO

ALTER TABLE dbo.estimates DROP COLUMN damage_side;
ALTER TABLE dbo.estimates DROP COLUMN part_details;
GO
```

**Warning:** This will permanently delete all data in these columns!

### Notes
- The migration is safe to run multiple times (it checks if columns exist before adding them)
- Existing estimate records will have NULL values for these new fields
- Both fields are optional (nullable) and won't affect existing functionality
- New estimates created through the UI will be able to capture this information

### Changes Made
- **Database**: Added `damage_side` and `part_details` columns to `estimates` table
- **Backend API**: Updated `/server/src/routes/estimates.js` to accept and store these fields
- **Frontend Form**: Updated `NewEstimate.js` to include input fields for damage side and part details
- **Frontend Display**: Updated `EstimateComparison.js` to show these fields in the cost breakdown

### Support
If you encounter any issues running this migration, please check:
1. Database connection is working
2. You have ALTER TABLE permissions
3. The AutoRepairDB database exists
4. The estimates table exists in the dbo schema
