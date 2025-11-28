# Autorepair Pro - Complete Workflow Guide

## Overview
This document describes the complete claims-to-invoice workflow implemented in the Autorepair Pro system.

---

## 1. Claim Creation

### Manual Entry
- Navigate to **Claims** → Click **+ New Claim**
- Fill in claim details:
  - Policy Number
  - Insured Name (required)
  - Vehicle Make (required)
  - Vehicle Model (required)
  - Vehicle Year
  - Vehicle Plate
  - Accident Date
  - Claim Amount
  - Garage ID
- System auto-generates claim number: `CLM-YYYYMMDD-XXXX`
- Initial status: **Open**

### Bulk Upload (Excel)
1. Click **Download Template** button
2. Fill Excel with columns:
   - policy_number, insured_name, vehicle_make, vehicle_model
   - vehicle_year, vehicle_plate, accident_date, claim_amount, garage_id
3. Upload Excel file (.xlsx or .xls)
4. System shows results:
   - Total records processed
   - Successful imports
   - Failed records with error details

### External API Integration
**Endpoint:** `POST /api/claims/external/submit`

**Request:**
```json
{
  "external_system_id": "EXT-12345",
  "policy_number": "POL-001",
  "insured_name": "John Doe",
  "vehicle_make": "Toyota",
  "vehicle_model": "Camry",
  "vehicle_year": 2020,
  "vehicle_plate": "ABC-123",
  "accident_date": "2025-01-15",
  "claim_amount": 5000,
  "garage_id": 10
}
```

**Response:**
```json
{
  "success": true,
  "message": "Claim submitted successfully",
  "claim_number": "CLM-20250127-1234",
  "claim_id": 501,
  "external_system_id": "EXT-12345"
}
```

---

## 2. Estimate Creation (Garage End)

### Who Can Create:
- Garage users (`garage_user` role)
- Administrators

### Process:
1. Navigate to **Estimates** → **+ New Estimate**
2. Select claim from dropdown
3. Enter estimate details:
   - Parts cost
   - Labor cost
   - Other charges
   - Detailed description/notes
4. System calculates total amount
5. Submit estimate
6. Initial status: **Draft**

### Estimate Workflow:
- **Draft** → Created by garage, not yet submitted
- **Submitted** → Sent to adjuster for review
- **Under Review** → Being evaluated by adjuster
- **Approved** → Accepted by adjuster
- **Rejected** → Declined by adjuster
- **Revised** → Garage made changes after feedback

---

## 3. Estimate Approval Workflow (Adjuster/Admin End)

### Who Can Approve:
- Insurance Adjusters (`adjuster` role)
- Administrators

### Features:
1. **View All Estimates** for assigned claims
2. **Compare Multiple Estimates** for same claim side-by-side
3. **AI Suggestion System**:
   - Compares all estimates for a claim
   - Highlights lowest quote
   - Shows cost differences
   - Suggests approval for best value

4. **Actions Available**:
   - **Approve**: Accept estimate and proceed to invoicing
   - **Reject**: Decline with reason/feedback
   - **Request Revision**: Ask garage to adjust estimate

### Comparison View:
```
Claim: CLM-20250127-1234 (Toyota Camry 2020)

Estimate #1 (EST-001)          Estimate #2 (EST-002)         Estimate #3 (EST-003)
Garage: City Motors            Garage: Auto Fix Pro          Garage: Quick Repair
Parts: $2,500                  Parts: $2,200 ✓ LOWEST       Parts: $2,800
Labor: $1,500                  Labor: $1,400 ✓ LOWEST       Labor: $1,600
Total: $4,000                  Total: $3,600 ✓ BEST VALUE  Total: $4,400

💡 SUGGESTION: Approve EST-002 from Auto Fix Pro
   - Lowest total cost ($3,600)
   - Saves $400 vs highest estimate
   - Within reasonable range
```

---

## 4. Invoice Creation (Garage End)

### Prerequisites:
- Estimate must be **Approved**

### Process:
1. Navigate to **Invoices** → **+ New Invoice**
2. Select approved estimate
3. System auto-populates:
   - Estimate details
   - Claim information
   - Total amount
4. Enter:
   - Issue date (auto: today)
   - Due date
   - Additional notes
5. System generates invoice number: `INV-YYYYMMDD-XXXX`
6. Initial status: **Draft**

### Invoice Workflow:
- **Draft** → Created, not yet sent
- **Sent** → Submitted to insurer
- **Paid** → Payment received
- **Overdue** → Past due date, unpaid
- **Cancelled** → Invoice cancelled

### Payment Processing:
- Adjuster/Admin marks invoice as **Paid**
- Records payment method (Cash, Check, Credit Card, Bank Transfer)
- Records payment date
- Status changes to **Paid**

---

## Complete Workflow Diagram

```
┌─────────────────┐
│  Create Claim   │
│  (CLM-XXXXXX)   │
│  Status: Open   │
└────────┬────────┘
         │
         ├──► Manual Entry
         ├──► Excel Upload
         └──► External API
         │
         ▼
┌─────────────────────┐
│  Assign to Garage   │
│  (Optional)         │
└─────────┬───────────┘
          │
          ▼
┌──────────────────────┐
│  Garage Creates      │
│  Estimate            │
│  (EST-XXXXXX)        │
│  Status: Draft       │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│  Submit to Adjuster  │
│  Status: Submitted   │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────────┐
│  Adjuster Reviews        │
│  - View all estimates    │
│  - Compare side-by-side  │
│  - AI suggests lowest    │
└──────────┬───────────────┘
           │
     ┌─────┼─────┐
     │           │
     ▼           ▼
┌─────────┐  ┌─────────┐
│ Reject  │  │ Approve │
└────┬────┘  └────┬────┘
     │            │
     │            ▼
     │     ┌──────────────────┐
     │     │  Garage Creates  │
     │     │  Invoice         │
     │     │  (INV-XXXXXX)    │
     │     │  Status: Draft   │
     │     └────────┬─────────┘
     │              │
     │              ▼
     │     ┌──────────────────┐
     │     │  Send Invoice    │
     │     │  Status: Sent    │
     │     └────────┬─────────┘
     │              │
     │              ▼
     │     ┌──────────────────┐
     │     │  Mark as Paid    │
     │     │  Status: Paid    │
     │     └──────────────────┘
     │
     ▼
┌─────────────────┐
│ Request Revise  │
│ Status: Revised │
└─────────────────┘
```

---

## Role-Based Access

### Administrator
- ✅ Create/view/edit claims
- ✅ Create/view/edit estimates
- ✅ Approve/reject estimates
- ✅ Create/view/edit invoices
- ✅ Mark invoices as paid
- ✅ Access database tables

### Insurance Adjuster
- ✅ View claims
- ✅ View estimates
- ✅ Approve/reject estimates
- ✅ View invoices
- ✅ Mark invoices as paid
- ❌ Cannot access database tables

### Garage User
- ✅ View assigned claims
- ✅ Create/edit estimates
- ✅ Create/send invoices
- ❌ Cannot approve own estimates
- ❌ Cannot access database tables

---

## API Endpoints Summary

### Claims
- `GET /api/claims` - List claims (paginated, filtered)
- `GET /api/claims/:id` - Get single claim
- `POST /api/claims` - Create new claim
- `POST /api/claims/upload` - Bulk upload from Excel
- `POST /api/claims/external/submit` - External system integration
- `PATCH /api/claims/:id/status` - Update claim status

### Estimates
- `GET /api/estimates` - List estimates (paginated, filtered)
- `GET /api/estimates/:id` - Get single estimate
- `POST /api/estimates` - Create new estimate
- `PATCH /api/estimates/:id/status` - Update estimate status
- `GET /api/estimates/compare/:claimId` - Compare all estimates for a claim

### Invoices
- `GET /api/invoices` - List invoices (paginated, filtered)
- `GET /api/invoices/:id` - Get single invoice
- `POST /api/invoices` - Create new invoice
- `PATCH /api/invoices/:id/status` - Update invoice status
- `PATCH /api/invoices/:id/pay` - Mark invoice as paid

---

## Database Schema

### dbo.claims
- claim_id (PK)
- claim_number (unique)
- policy_number
- insured_name
- vehicle_make, vehicle_model, vehicle_year, vehicle_plate
- accident_date
- claim_status
- claim_amount
- garage_id (FK)
- assigned_to_user_id (FK)

### dbo.estimates
- estimate_id (PK)
- estimate_number (unique)
- claim_id (FK)
- garage_id (FK)
- parts_cost
- labor_cost
- other_charges
- total_amount
- estimate_status
- notes

### dbo.invoices
- invoice_id (PK)
- invoice_number (unique)
- estimate_id (FK)
- claim_id (FK)
- total_amount
- issue_date
- due_date
- payment_date
- payment_method
- invoice_status
- notes

---

**Last Updated:** November 27, 2025
