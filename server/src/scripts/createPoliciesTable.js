const { getPool } = require('../config/db');

async function createPoliciesTable() {
    try {
        const pool = await getPool();

        console.log('Creating policies table...\n');

        // Create policies table
        await pool.request().query(`
            IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='policies' AND xtype='U')
            BEGIN
                CREATE TABLE dbo.policies (
                    policy_id INT IDENTITY(1,1) PRIMARY KEY,
                    policy_number NVARCHAR(255) NOT NULL UNIQUE,
                    insured_name NVARCHAR(255) NOT NULL,
                    insured_email NVARCHAR(255),
                    insured_mobile NVARCHAR(50),
                    insured_address NVARCHAR(500),
                    vehicle_make NVARCHAR(255),
                    vehicle_model NVARCHAR(255),
                    vehicle_year INT,
                    vehicle_plate NVARCHAR(255),
                    vehicle_vin NVARCHAR(255),
                    policy_type NVARCHAR(100), -- Comprehensive, Third Party, etc.
                    coverage_amount DECIMAL(18,3),
                    premium_amount DECIMAL(18,3),
                    deductible_amount DECIMAL(18,3),
                    policy_start_date DATETIMEOFFSET,
                    policy_end_date DATETIMEOFFSET,
                    policy_status NVARCHAR(50), -- Active, Expired, Cancelled, Suspended
                    payment_frequency NVARCHAR(50), -- Annual, Semi-Annual, Quarterly, Monthly
                    garage_id INT,
                    agent_name NVARCHAR(255),
                    createdAt DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET(),
                    updatedAt DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET()
                )
            END
        `);

        console.log('✓ Policies table created successfully\n');

        // Get unique policy numbers from claims table
        const claimsResult = await pool.request().query(`
            SELECT DISTINCT
                policy_number,
                insured_name,
                vehicle_make,
                vehicle_model,
                vehicle_year,
                vehicle_plate
            FROM dbo.claims
            WHERE policy_number IS NOT NULL
            ORDER BY policy_number
        `);

        console.log(`Found ${claimsResult.recordset.length} unique policies in claims table\n`);

        // Insert policies based on claims data
        let insertedCount = 0;
        for (const claim of claimsResult.recordset) {
            try {
                // Generate policy dates (1 year coverage)
                const startDate = new Date();
                startDate.setMonth(startDate.getMonth() - Math.floor(Math.random() * 12)); // Random start within last year
                const endDate = new Date(startDate);
                endDate.setFullYear(endDate.getFullYear() + 1);

                // Generate coverage and premium amounts
                const coverageAmount = Math.floor(Math.random() * 40000) + 10000; // OMR 10,000 to 50,000
                const premiumAmount = Math.floor(coverageAmount * 0.05 * 100) / 100; // 5% of coverage
                const deductibleAmount = Math.floor(Math.random() * 500) + 100; // OMR 100 to 600

                // Determine policy status based on end date
                const now = new Date();
                let policyStatus = 'Active';
                if (endDate < now) {
                    policyStatus = 'Expired';
                } else if (startDate > now) {
                    policyStatus = 'Pending';
                }

                // Policy types
                const policyTypes = ['Comprehensive', 'Third Party', 'Third Party Plus'];
                const policyType = policyTypes[Math.floor(Math.random() * policyTypes.length)];

                // Payment frequencies
                const paymentFrequencies = ['Annual', 'Semi-Annual', 'Quarterly', 'Monthly'];
                const paymentFrequency = paymentFrequencies[Math.floor(Math.random() * paymentFrequencies.length)];

                // Generate email and mobile
                const emailDomain = ['gmail.com', 'outlook.com', 'yahoo.com', 'hotmail.com'];
                const email = `${claim.insured_name.toLowerCase().replace(/\s+/g, '.')}@${emailDomain[Math.floor(Math.random() * emailDomain.length)]}`;
                const mobile = `+968 9${Math.floor(Math.random() * 9000) + 1000}${Math.floor(Math.random() * 9000) + 1000}`;

                await pool.request()
                    .input('policy_number', claim.policy_number)
                    .input('insured_name', claim.insured_name)
                    .input('insured_email', email)
                    .input('insured_mobile', mobile)
                    .input('vehicle_make', claim.vehicle_make)
                    .input('vehicle_model', claim.vehicle_model)
                    .input('vehicle_year', claim.vehicle_year)
                    .input('vehicle_plate', claim.vehicle_plate)
                    .input('policy_type', policyType)
                    .input('coverage_amount', coverageAmount)
                    .input('premium_amount', premiumAmount)
                    .input('deductible_amount', deductibleAmount)
                    .input('policy_start_date', startDate.toISOString())
                    .input('policy_end_date', endDate.toISOString())
                    .input('policy_status', policyStatus)
                    .input('payment_frequency', paymentFrequency)
                    .query(`
                        INSERT INTO dbo.policies (
                            policy_number, insured_name, insured_email, insured_mobile,
                            vehicle_make, vehicle_model, vehicle_year, vehicle_plate,
                            policy_type, coverage_amount, premium_amount, deductible_amount,
                            policy_start_date, policy_end_date, policy_status, payment_frequency,
                            createdAt, updatedAt
                        )
                        VALUES (
                            @policy_number, @insured_name, @insured_email, @insured_mobile,
                            @vehicle_make, @vehicle_model, @vehicle_year, @vehicle_plate,
                            @policy_type, @coverage_amount, @premium_amount, @deductible_amount,
                            @policy_start_date, @policy_end_date, @policy_status, @payment_frequency,
                            SYSDATETIMEOFFSET(), SYSDATETIMEOFFSET()
                        )
                    `);

                insertedCount++;
                console.log(`✓ Inserted policy: ${claim.policy_number} - ${claim.insured_name}`);

            } catch (err) {
                if (err.message.includes('duplicate')) {
                    console.log(`  Skipped (already exists): ${claim.policy_number}`);
                } else {
                    console.error(`  Error inserting ${claim.policy_number}:`, err.message);
                }
            }
        }

        console.log(`\n✓ Successfully inserted ${insertedCount} policies\n`);

        // Show sample policies
        const samplePolicies = await pool.request().query(`
            SELECT TOP 5
                policy_number,
                insured_name,
                vehicle_make,
                vehicle_model,
                policy_type,
                coverage_amount,
                premium_amount,
                policy_status,
                FORMAT(policy_start_date, 'yyyy-MM-dd') as start_date,
                FORMAT(policy_end_date, 'yyyy-MM-dd') as end_date
            FROM dbo.policies
            ORDER BY policy_number
        `);

        console.log('=== SAMPLE POLICIES ===\n');
        samplePolicies.recordset.forEach(p => {
            console.log(`Policy: ${p.policy_number}`);
            console.log(`  Insured: ${p.insured_name}`);
            console.log(`  Vehicle: ${p.vehicle_year || 'N/A'} ${p.vehicle_make} ${p.vehicle_model}`);
            console.log(`  Type: ${p.policy_type}`);
            console.log(`  Coverage: OMR ${p.coverage_amount?.toFixed(3) || '0.000'}`);
            console.log(`  Premium: OMR ${p.premium_amount?.toFixed(3) || '0.000'}`);
            console.log(`  Status: ${p.policy_status}`);
            console.log(`  Period: ${p.start_date} to ${p.end_date}`);
            console.log('');
        });

        // Get statistics
        const stats = await pool.request().query(`
            SELECT
                COUNT(*) as total_policies,
                SUM(CASE WHEN policy_status = 'Active' THEN 1 ELSE 0 END) as active_policies,
                SUM(CASE WHEN policy_status = 'Expired' THEN 1 ELSE 0 END) as expired_policies,
                AVG(coverage_amount) as avg_coverage,
                AVG(premium_amount) as avg_premium
            FROM dbo.policies
        `);

        const s = stats.recordset[0];
        console.log('=== STATISTICS ===');
        console.log(`Total Policies: ${s.total_policies}`);
        console.log(`Active: ${s.active_policies}`);
        console.log(`Expired: ${s.expired_policies}`);
        console.log(`Average Coverage: OMR ${s.avg_coverage?.toFixed(3) || '0.000'}`);
        console.log(`Average Premium: OMR ${s.avg_premium?.toFixed(3) || '0.000'}`);

    } catch (error) {
        console.error('Error:', error);
    } finally {
        process.exit(0);
    }
}

createPoliciesTable();
