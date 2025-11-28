USE AutoRepairDB;
GO

-- Create claim_images table
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'claim_images' AND schema_id = SCHEMA_ID('dbo'))
BEGIN
    CREATE TABLE dbo.claim_images (
        image_id INT IDENTITY(1,1) PRIMARY KEY,
        claim_id INT NOT NULL,
        event_type NVARCHAR(20) NOT NULL CHECK (event_type IN ('initial', 'follow-up', 'final')),
        image_name NVARCHAR(255),
        image_filename NVARCHAR(255) NOT NULL,
        image_path NVARCHAR(500) NOT NULL,
        file_size_kb INT,
        uploaded_date DATETIMEOFFSET DEFAULT SYSDATETIMEOFFSET(),
        notes NVARCHAR(MAX),
        created_by INT,
        modified_by INT,
        createdAt DATETIMEOFFSET DEFAULT SYSDATETIMEOFFSET(),
        updatedAt DATETIMEOFFSET DEFAULT SYSDATETIMEOFFSET(),
        CONSTRAINT FK_claim_images_claim FOREIGN KEY (claim_id) REFERENCES dbo.claims(claim_id) ON DELETE CASCADE,
        CONSTRAINT FK_claim_images_created_by FOREIGN KEY (created_by) REFERENCES dbo.users(user_id),
        CONSTRAINT FK_claim_images_modified_by FOREIGN KEY (modified_by) REFERENCES dbo.users(user_id)
    );

    -- Create indexes for better query performance
    CREATE INDEX IX_claim_images_claim_id ON dbo.claim_images(claim_id);
    CREATE INDEX IX_claim_images_event_type ON dbo.claim_images(event_type);
    CREATE INDEX IX_claim_images_uploaded_date ON dbo.claim_images(uploaded_date DESC);

    PRINT 'Table claim_images created successfully';
END
ELSE
BEGIN
    PRINT 'Table claim_images already exists';
END
GO
