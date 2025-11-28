
-- Add damage_side column (e.g., Front, Rear, Left Side, Right Side, etc.)
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'dbo.estimates') AND name = 'damage_side')
BEGIN
    ALTER TABLE dbo.estimates
    ADD damage_side NVARCHAR(100) NULL;
    PRINT 'Column damage_side added successfully';
END
ELSE
BEGIN
    PRINT 'Column damage_side already exists';
END
GO

-- Add part_details column (detailed description of parts/damage)
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'dbo.estimates') AND name = 'part_details')
BEGIN
    ALTER TABLE dbo.estimates
    ADD part_details NVARCHAR(MAX) NULL;
    PRINT 'Column part_details added successfully';
END
ELSE
BEGIN
    PRINT 'Column part_details already exists';
END
GO

PRINT 'Migration completed successfully';
GO
