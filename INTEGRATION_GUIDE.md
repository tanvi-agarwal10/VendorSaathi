# Integration Guide: Railway Vendor License Management System (RVLMS)

This document outlines the integration of the frontend and backend components of the RVLMS.

## 1. Authentication Flow

### Login (`/login`)
- **Frontend**: `src/app/login/page.tsx`
- **Backend**: `/api/auth/login`
- **Process**:
    1. User enters credentials.
    2. Frontend sends `POST` request to `/api/auth/login`.
    3. Backend verifies credentials and returns a JWT token.
    4. Frontend stores the token in `localStorage` (`token`, `user`).
    5. User is redirected based on role (`/vendor/dashboard` or `/admin/dashboard`).

## 2. Vendor Module

### Vendor Dashboard (`/vendor/dashboard`)
- **Frontend**: `src/app/vendor/dashboard/page.tsx`
- **Backend**: `/api/vendor/dashboard`
- **Data Fetched**:
    - License Status (Active/Expired/Pending)
    - Days Remaining
    - Recent Applications
- **Integration**:
    - The page fetches data on mount using the stored JWT token.
    - Displays "Loading..." while fetching.
    - Redirects to login if token is missing or invalid.

### New License Application (`/vendor/license/new`)
- **Frontend**: `src/app/vendor/license/new/page.tsx`
- **Backend**: `/api/vendor/license/apply`
- **Process**:
    1. Vendor fills out the form (Name, DOB, Aadhaar, PAN, Address, Photo).
    2. Frontend sends `POST` request to `/api/vendor/license/apply`.
    3. Backend creates a `Vendor` profile (if not exists) and a `LicenseRequest` (Type: ISSUE).
    4. Backend logs the action using `winston`.

## 3. Admin Module

### Admin Dashboard (`/admin/dashboard`)
- **Frontend**: `src/app/admin/dashboard/page.tsx`
- **Backend**: `/api/admin/dashboard`
- **Data Fetched**:
    - Total Vendors
    - Issued Licenses
    - Pending Licenses
    - Expired Licenses
    - Recent Vendors Table
- **Integration**:
    - Fetches aggregated stats from the backend.
    - Uses Redis caching (60s TTL) for performance.

### License Approval (`/admin/license-requests`)
- **Backend**: `/api/admin/license/approve`
- **Process**:
    - Admin approves a request.
    - Backend updates `Vendor` profile (if UPDATE).
    - Backend generates `License` (if ISSUE).
    - Backend extends `expiry_date` (if RENEW).
    - Backend invalidates Redis cache.

## 4. Logging & Monitoring

- **Logger**: `src/lib/logger.ts` uses `winston`.
- **Usage**: Integrated into all critical API routes (`apply`, `update`, `approve`, `reject`, `dashboard`).
- **Logs**:
    - Info: Normal operations (e.g., "License request created").
    - Warn: Unauthorized attempts, validation failures.
    - Error: Server errors, database exceptions.

## 5. Caching Strategy (Redis)

- **Dashboard Stats**: Cached for 60 seconds.
- **Vendor List**: Cached for 5 minutes.
- **Cache Invalidation**:
    - Approval/Rejection invalidates pending request lists.
    - New application submission invalidates vendor dashboard cache.

## 6. Security

- **JWT**: All protected routes verify `Authorization: Bearer <token>`.
- **RBAC**: Middleware/Helper `getAuth` checks for specific roles (`ADMIN` vs `VENDOR`).
- **Input Validation**: Zod schemas used in backend (via `userSchema.ts`).

## 7. Next Steps for Production

- **File Storage**: Replace simulated photo upload with AWS S3 or Cloudinary.
- **Email Notifications**: Integrate SendGrid/Nodemailer for status updates.
- **Payment Gateway**: Integrate Stripe/Razorpay for license fees.
