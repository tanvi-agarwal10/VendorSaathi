## VendorSaathi – Project Overview

VendorSaathi (Railway Vendor License Management System – RVLMS) is a role‑based web application that digitizes the end‑to‑end lifecycle of railway vendor licenses: onboarding, issuance, renewal, compliance, and support.

It is built with **Next.js (TypeScript)** on the frontend and **PostgreSQL (via Prisma)** on the backend, with **Redis** used for caching and **JWT** for authentication.

---

## High‑Level Architecture

- **Framework**: Next.js App Router in `src/app` (all pages and API route handlers live here).
- **Language**: TypeScript with strict settings enabled.
- **Database**: PostgreSQL (Neon), accessed through Prisma ORM.
- **Caching**: Redis (ioredis) for dashboard and list caching.
- **Auth**:
  - JWT-based authentication with `JWT_SECRET`.
  - Role-based access control (`ADMIN` vs `VENDOR`) enforced in API handlers.
  - Request validation with **Zod** schemas.
- **Logging**: Winston logger for structured application logs.
- **Containerization**: Docker + Docker Compose for local/dev environments.

---

## Frontend: Routes & UX

All routes and layouts are in `src/app` using the App Router.

### Public Routes

- **`/` – Landing page**
  - Introduces VendorSaathi and the problem space (railway vendor license management).
  - CTA buttons to **Sign In** (`/login`) and **Get Started** (`/register`).
  - Marketing content explaining benefits: digital licensing, security, and efficient management.

- **`/login` – Vendor/Admin login**
  - Client‑side role toggle between **Vendor** and **Admin**.
  - Email + password fields with password reveal toggle and “Forgot password?” link.
  - Currently uses client routing to send users to `/vendor/dashboard` or `/admin/dashboard` based on role (backend login endpoint exists and is ready to be integrated).

- **`/register` – Create Account**
  - “Create Account” form with:
    - Role toggle (Vendor/Admin).
    - Full Name, Email, Password, Confirm Password.
  - On submit, currently redirects to `/login?role=…` (frontend‑only flow). Backend signup endpoint supports the same fields and will be wired in.

- **`/forgot-password` – Password reset placeholder**
  - Simple form to submit email and displays a success message.
  - No backend wiring yet; ready to connect to a future reset‑token flow.

### Vendor Area

Vendor experience is wrapped in a shared shell (`Layout`) composed of:

- `Sidebar` – navigation (Dashboard, My License, Applications, Support, Settings).
- `Navbar` – top bar with user context.

Key vendor pages:

- **`/vendor/dashboard` – Vendor dashboard**
  - Cards showing license status, days until expiry, pending requests, and total applications.
  - Quick actions to raise a support ticket and navigate to applications.
  - Currently uses mock data; a fully functional API (`GET /api/vendor/dashboard`) is implemented and ready to be integrated.

- **`/vendor/license` – My License**
  - Highlights the current license: ID, status, issue/expiry dates, and days remaining.
  - Vendor profile panel: name, phone number, station allotted, DOB, address, photo.
  - Action buttons for **New License**, **Renew License**, **Request Update**, **Download License** (backend endpoints exist for apply/update; renewal is partially modeled).

- **`/vendor/license/new` – New License Application**
  - Guided application form:
    - Photo, full name, phone, DOB, allotted station, address.
  - Currently shows an alert on submit; designed to connect directly to `POST /api/vendor/license/apply` (which creates/updates vendor profile and opens a new `LicenseRequest`).

- **`/vendor/license/renew` – Renew License**
  - Pre‑filled form with current vendor details.
  - Lets user update only changed fields, then submit a renewal request (planned connection to backend).

- **`/vendor/applications` – Applications overview**
  - Summary cards (Pending, Completed).
  - Filter tabs (All, Pending, Completed).
  - “New Application” button → `/vendor/license/new`.
  - Placeholder empty state until wired to license request history.

- **`/vendor/support` & `/vendor/support/new` – Support tickets**
  - Overview page with counts and filters (All, Open, Resolved).
  - “New Ticket” button leads to new ticket form.
  - New ticket form collects subject + detailed description and is intended to call `POST /api/vendor/ticket`.

- **`/vendor/settings` – Settings**
  - Placeholder sections:
    - Profile – name, email, contact.
    - Notifications – license/ticket notification preferences.
    - Security – password/security configuration.
  - Designed as an entry point for user preference and profile update flows.

### Admin Area

- **`/admin/login` – Admin login**
  - Admin‑centric login UI with a quick toggle back to vendor login.
  - Intended to reuse the same backend auth as `/login`.

- **`/admin/dashboard` – Admin dashboard**
  - High-level cards for vendor/license metrics and recent activity.
  - Currently uses placeholder values; backed by a real API (`GET /api/admin/dashboard`) that aggregates stats and recent vendors.

### Error Handling

- **`not-found.tsx`**
  - Custom 404 page that shows:
    - A friendly message.
    - The **route** that failed using `usePathname()`.
  - Helps debug routing issues and improves UX for users who mistype URLs.

---

## Backend: API Endpoints & Behavior

All APIs are **App Router route handlers** under `src/app/api`.

### Auth & User

- **`POST /api/auth/signup`**
  - Validated by Zod `signupSchema`:
    - `fullName`, `email`, `password`, `confirmPassword`, `role ("ADMIN" | "VENDOR")`.
  - Ensures email uniqueness.
  - Hashes password with bcrypt and creates a `User` (with optional `full_name`).
  - If role is `VENDOR`, creates a `Vendor` profile (initial or placeholder profile).

- **`POST /api/auth/login`**
  - Validated by `loginSchema` (`email`, `password`).
  - Looks up `User` by email, compares bcrypt hash.
  - Returns a signed JWT: `{ user_id, email, role }` with 1‑hour expiry.

- **`GET /api/users`**
  - Authenticated via `getAuth`.
  - Returns the decoded JWT payload for the current user.

### Vendor APIs

- **`GET /api/vendor/dashboard`**
  - Authenticated vendor only.
  - Uses Redis (`vendor:dashboard:{user_id}`) to cache results for 60s.
  - Returns:
    - License stats (ID, status, issue/expiry, days remaining).
    - Pending request count.
    - Total applications.
    - Recent applications derived from `LicenseRequest`s.

- **`GET /api/vendor/license`**
  - Authenticated vendor only.
  - Uses Redis (`vendor:license:{user_id}`) as a 5‑minute cache.
  - Finds vendor by `user_id`, then most recent license by `issue_date`.

- **`POST /api/vendor/license/apply`**
  - Authenticated vendor.
  - Ensures `Vendor` profile exists (creates if absent using submitted data).
  - Rejects if a PENDING request already exists.
  - Creates a new `LicenseRequest` with type `ISSUE`.

- **`POST /api/vendor/license/update`**
  - Authenticated vendor.
  - Ensures the authenticated user owns the given `vendor_id`.
  - Creates a `LicenseRequest` with type `UPDATE` and a JSON payload of requested changes.

- **`POST /api/vendor/ticket`**
  - Authenticated vendor.
  - Validates that the vendor belongs to the current user.
  - Creates a `SupportTicket` with status `OPEN`.

### Admin APIs

- **`GET /api/admin/dashboard`**
  - ADMIN only.
  - Uses Redis (`admin:dashboard:stats`) with 60s TTL.
  - Aggregates:
    - Total vendors.
    - Count of ACTIVE licenses.
    - Count of PENDING license requests.
    - Count of EXPIRED licenses.
    - List of recent vendors and their most recent license.

- **`GET /api/admin/license-requests`**
  - ADMIN only.
  - Returns all PENDING `LicenseRequest`s including vendor details.
  - Cached under `admin:license-requests:pending` for 60s.

- **`GET /api/admin/licenses`**
  - ADMIN only, via `getAuthWithRole`.
  - Returns all licenses including vendor and user email.
  - Cached under `admin:licenses:all` for 5 minutes.

- **`POST /api/admin/license/approve`**
  - ADMIN only.
  - Looks up the specified PENDING `LicenseRequest` and runs a transaction:
    - `ISSUE`: creates a new ACTIVE license with generated UID and 1‑year validity.
    - `UPDATE`: applies JSON changes to the vendor profile.
    - `RENEW`: extends the latest license’s expiry by 1 year (respecting expired vs active cases).
  - Marks the request as APPROVED and sets reviewer fields.
  - Clears the pending‑requests cache and logs the action via Winston.

- **`POST /api/admin/license/reject`**
  - ADMIN only.
  - Marks the request as REJECTED with reviewer metadata.
  - Clears the pending‑requests cache and logs the action.

- **`POST /api/admin/inspection`**
  - ADMIN only.
  - Creates an `Inspection` entry tying together vendor, license, inspection date/status, remarks, and the inspecting admin.

- **`GET /api/admin/vendors`**
  - ADMIN only.
  - Returns the vendor list with associated user fields (`email`, `role`, `is_active`).

---

## Data Model & Relationships (Prisma)

Key entities (from `prisma/schema.prisma`):

- **User**
  - Auth and role information.
  - One‑to‑one with `Vendor` (for vendor accounts).
  - Also used for admins who review requests, inspect vendors, and are assigned support tickets.

- **Vendor**
  - Detailed vendor profile (identity, contact, station, etc.).
  - One vendor can have:
    - Many `LicenseRequest`s.
    - Many `License`s over time.
    - Many `Inspection`s and `SupportTicket`s.

- **LicenseRequest**
  - Tracks all license workflow actions (ISSUE, UPDATE, RENEW).
  - References `vendor`, `reviewed_by` (admin user), and stores JSON `request_data`.

- **License**
  - Represents an issued license with UID, validity dates, and status.
  - Linked back to `Vendor` and used by `Inspection`s.

- **Inspection**
  - Records compliance checks tied to a specific vendor and license, performed by an admin inspector.

- **SupportTicket**
  - Captures support issues initiated by vendors, with status and optional assigned admin.

- **Notification**
  - Generic user‑facing notifications (license events, tickets, system updates).

- **AuditLog**
  - Administrative actions for auditability (who did what to which entity and when).

The schema is normalized and indexed for common queries like:

- “All pending license requests for admin review.”
- “Latest license and its status for a vendor.”
- “Inspection history for a vendor.”
- “Support tickets and their status.”

---

## Infrastructure, Tooling & Workflow

- **TypeScript (strict)** – catches type issues early and enforces safer APIs.
- **ESLint + Prettier** – code quality and consistent formatting.
- **Husky + lint‑staged** – pre‑commit hooks to run lint/format on staged files.
- **Docker & Docker Compose**:
  - App container for Next.js.
  - Postgres container with persistent volume.
  - Redis container for caching.
- **Environment variables**:
  - `DATABASE_URL`, `JWT_SECRET`, `REDIS_URL`, and optional `NEXT_PUBLIC_API_BASE_URL`.
  - `.env.local` for secrets; `.env.example` as a template.

Git workflow (per `README`):

- Branch naming: `feature/*`, `fix/*`, `chore/*`, `docs/*`.
- Protected `main` branch; all changes via PRs.
- Code review checklist includes testing, linting, no leaked secrets, and small focused PRs.

---

## Learnings & Reflections

- Using the **App Router** with colocated pages and API route handlers keeps UI and backend behavior discoverable and cohesive.
- Combining **Zod** validation, **JWT** auth, and **Prisma** schema gives a strong contract at every layer:
  - Requests are validated at the edge.
  - Roles are enforced deep in API handlers.
  - Database integrity is guaranteed through well‑defined relations and enums.
- **Redis caching** significantly improves perceived performance for dashboards and list views and is cleanly integrated via a small `redis` helper.
- **Winston logging** around critical flows (approvals, rejections, unauthorized access) lays the foundation for real production observability and auditing.
- The current UI uses mock data, but the backend contracts are already in place, enabling a smooth transition from prototype → production by simply wiring components to existing APIs.

---

## Recommended Next Steps

1. **Wire UI to APIs**
   - Replace mock data in vendor and admin dashboards with calls to their respective endpoints.
   - Connect license application, update, renewal, and support forms to the implemented APIs.

2. **Harden Auth Integration**
   - Persist JWTs in secure cookies and centralize auth state.
   - Add middleware to protect `/vendor/*` and `/admin/*` routes and redirect unauthenticated users.

3. **Vendor Profile & Settings**
   - Build out `/vendor/settings` to manage full vendor profile, notification preferences, and password changes.

4. **Admin Tooling**
   - Create a dedicated Admin “License Requests” UI to drive `approve`/`reject` APIs.
   - Surface inspection and ticket information in admin views.

5. **Testing & Monitoring**
   - Add integration tests around the main flows (auth, license workflow, support).
   - Extend logging and, optionally, ship logs to an external service for monitoring.

This document is intended as a living overview of how VendorSaathi is structured and how its pieces interact. It should help onboard new contributors quickly and guide future implementation work.

