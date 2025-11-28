USE AutoRepairDB;
GO

-- Create estimate_line_items table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'estimate_line_items' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.estimate_line_items (
        line_item_id INT IDENTITY(1,1) PRIMARY KEY,
        estimate_id INT NOT NULL,
        item_type NVARCHAR(20) NOT NULL CHECK (item_type IN ('part', 'labor', 'other')),
        item_description NVARCHAR(500) NOT NULL,
        quantity DECIMAL(10,2) DEFAULT 1,
        unit_price DECIMAL(10,3) NOT NULL,
        total_price DECIMAL(10,3) NOT NULL,
        notes NVARCHAR(MAX),
        created_by INT,
        modified_by INT,
        createdAt DATETIMEOFFSET DEFAULT SYSDATETIMEOFFSET(),
        updatedAt DATETIMEOFFSET DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_estimate_line_items_estimate FOREIGN KEY (estimate_id) REFERENCES dbo.estimates(estimate_id) ON DELETE CASCADE,
        CONSTRAINT FK_estimate_line_items_created_by FOREIGN KEY (created_by) REFERENCES dbo.users(user_id),
        CONSTRAINT FK_estimate_line_items_modified_by FOREIGN KEY (modified_by) REFERENCES dbo.users(user_id)
    );

    -- Create indexes for better query performance
    CREATE INDEX IX_estimate_line_items_estimate_id ON dbo.estimate_line_items(estimate_id);
    CREATE INDEX IX_estimate_line_items_item_type ON dbo.estimate_line_items(item_type);

    PRINT 'Table estimate_line_items created successfully';
END
ELSE
BEGIN
    PRINT 'Table estimate_line_items already exists';
END
GO

-- Create estimate_line_item_attachments table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'estimate_line_item_attachments' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.estimate_line_item_attachments (
        attachment_id INT IDENTITY(1,1) PRIMARY KEY,
        line_item_id INT NOT NULL,
        attachment_name NVARCHAR(255),
        attachment_filename NVARCHAR(255) NOT NULL,
        attachment_path NVARCHAR(500) NOT NULL,
        file_size_kb INT,
        ocr_text NVARCHAR(MAX),
        ocr_processed BIT DEFAULT 0,
        uploaded_date DATETIMEOFFSET DEFAULT SYSDATETIMEOFFSET(),
        notes NVARCHAR(MAX),
        created_by INT,
        modified_by INT,
        createdAt DATETIMEOFFSET DEFAULT SYSDATETIMEOFFSET(),
        updatedAt DATETIMEOFFSET DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_line_item_attachments_line_item FOREIGN KEY (line_item_id) REFERENCES dbo.estimate_line_items(line_item_id) ON DELETE CASCADE,
        CONSTRAINT FK_line_item_attachments_created_by FOREIGN KEY (created_by) REFERENCES dbo.users(user_id),
        CONSTRAINT FK_line_item_attachments_modified_by FOREIGN KEY (modified_by) REFERENCES dbo.users(user_id)
    );

    -- Create indexes for better query performance
    CREATE INDEX IX_line_item_attachments_line_item_id ON dbo.estimate_line_item_attachments(line_item_id);
    CREATE INDEX IX_line_item_attachments_ocr_processed ON dbo.estimate_line_item_attachments(ocr_processed);

    PRINT 'Table estimate_line_item_attachments created successfully';
END
ELSE
BEGIN
    PRINT 'Table estimate_line_item_attachments already exists';
END
GO
