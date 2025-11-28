# Autorepair Pro - Login Credentials

## Database Authentication Setup

The application now uses **database-based authentication** with bcrypt password hashing.

---

## Available User Accounts

### 1. Administrator (Full Access)
- **Email:** `admin@insurer.com`
- **Password:** `admin123`
- **Role:** administrator
- **Access:**
  - ✅ Claims Management
  - ✅ Estimates Management
  - ✅ Invoices Management
  - ✅ Database Tables (Admin Only)
- **User:** Sarah Connor

---

### 2. Insurance Adjuster
- **Email:** `adj.smith@insurer.com`
- **Password:** `adjuster123`
- **Role:** adjuster
- **Access:**
  - ✅ Claims Management
  - ✅ Estimates Management
  - ✅ Invoices Management
  - ❌ Database Tables (Not Accessible)
- **User:** John Smith

---

### 3. Garage Manager
- **Email:** `mgmt@citymotors.com`
- **Password:** `garage123`
- **Role:** garage_user
- **Garage ID:** 10
- **Access:**
  - ✅ Claims Management
  - ✅ Estimates Management
  - ✅ Invoices Management
  - ❌ Database Tables (Not Accessible)
- **User:** Alex Chen

---

### 4. Garage Technician
- **Email:** `tech1@citymotors.com`
- **Password:** `tech123`
- **Role:** garage_user
- **Garage ID:** 10
- **Access:**
  - ✅ Claims Management
  - ✅ Estimates Management
  - ✅ Invoices Management
  - ❌ Database Tables (Not Accessible)
- **User:** Mike Davis

---

## Role Mapping

| Database Role    | Frontend Role | Database Tables Access |
|------------------|---------------|------------------------|
| administrator    | admin         | ✅ Yes                 |
| adjuster         | user          | ❌ No                  |
| garage_user      | user          | ❌ No                  |

---

## Password Security

All passwords are hashed using **bcrypt** with a salt factor of 10 before being stored in the database.

### Sample Hashed Passwords (from database):
- admin@insurer.com: `$2b$10$ECMtRbONbkkXKmhrARtDrObdKRj6Aqz20o9IllK.Qw1vsaVusQB6m`
- adj.smith@insurer.com: `$2b$10$ECMtRbONbkkXKmhrARtDrOJ50i3ey4qwpifYQ0vKytq6T.acwW5Ei`
- mgmt@citymotors.com: `$2b$10$ECMtRbONbkkXKmhrARtDrOLYjgYXYb0O2BQgoUvkCdC6HrkX4jXUK`
- tech1@citymotors.com: `$2b$10$ECMtRbONbkkXKmhrARtDrO/qoyW9KYw0BVo4RAOLGM7CJXPjp462e`

---

## Database Table Structure

### dbo.users
```sql
- user_id (int) - Primary Key
- email (nvarchar(255)) - Login email
- password_hash (nvarchar(255)) - Bcrypt hashed password
- first_name (nvarchar(255))
- last_name (nvarchar(255))
- user_role (nvarchar(255)) - administrator | adjuster | garage_user
- mobile_number (nvarchar(255))
- is_active (bit) - Account status
- createdAt (datetimeoffset)
- updatedAt (datetimeoffset)
- garage_id (int) - Foreign key to garage
```

---

## API Endpoints

### Authentication
- **POST** `/api/auth/login`
  - Body: `{ "email": "user@example.com", "password": "password123" }`
  - Response: `{ "success": true, "user": { ... } }`

### Claims
- **GET** `/api/claims?page=1&pageSize=20&status=Open`
- **GET** `/api/claims/:id`
- **PATCH** `/api/claims/:id/status`

### Estimates
- **GET** `/api/estimates?page=1&pageSize=20&status=Draft`
- **GET** `/api/estimates/:id`
- **POST** `/api/estimates`
- **PATCH** `/api/estimates/:id/status`

### Invoices
- **GET** `/api/invoices?page=1&pageSize=20&status=Sent`
- **GET** `/api/invoices/:id`
- **POST** `/api/invoices`
- **PATCH** `/api/invoices/:id/status`
- **PATCH** `/api/invoices/:id/pay`

### Database Tables (Admin Only)
- **GET** `/api/tables`
- **GET** `/api/tables/:schema/:tableName?page=1&pageSize=50`

---

## Scripts Available

### View Users
```bash
cd server
node src/scripts/viewUsers.js
```

### Setup/Update Passwords
```bash
cd server
node src/scripts/updatePasswords.js
```

---

## Quick Start

1. Start the server:
```bash
cd server
npm start
```

2. Start the client:
```bash
cd client
npm start
```

3. Open browser to `http://localhost:3000`

4. Login with any of the credentials above

---

## Notes

- Only **administrator** role can access Database Tables section
- All other roles (adjuster, garage_user) can access Claims, Estimates, and Invoices
- Passwords are verified using bcrypt.compare() against hashed values
- Inactive users (is_active = 0) cannot login
- Session data is stored in localStorage (for demo purposes)

---

**Last Updated:** November 27, 2025
