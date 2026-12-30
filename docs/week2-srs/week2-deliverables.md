# SalonCraft – Software Requirements Specification (SRS)
## University Final Year Project (FYP) · Week 2 Academic Deliverable
**Standard:** IEEE Std 830-1998 Compliant  
**Project:** SalonCraft – All-in-One Booking, Staff Scheduling & Commission App  
**Authors:** Final Year Engineering Team  
**Supervisor Review Date:** Academic Week 2  

---

## 1. Introduction

### 1.1 Purpose
This document provides a comprehensive Software Requirements Specification (SRS) for **SalonCraft**, an enterprise-grade multi-tenant web application tailored for salons, spas, and barbershops. It describes the complete functional requirements, non-functional requirements, external interface definitions, system constraints, and use cases necessary for engineering, verification, and FYP supervisory review.

### 1.2 Scope of the Software
SalonCraft is a full-stack digital solution engineered to resolve operational bottlenecks in retail personal care businesses. The core platform encompasses:
- Online self-service customer appointment booking with real-time conflict-free slot generation.
- Dynamic staff scheduling and capacity management.
- Multi-tier, configurable financial commission calculation engine utilizing arbitrary-precision decimal arithmetic.
- Point-of-Sale (POS) and payment recording for cash, card, and digital transactions.
- Google Gemini Generative AI conversational assistant for beauty consulting and operational business insights.
- Multi-tenant tenant-isolation architecture with role-based access control (RBAC).

### 1.3 Definitions, Acronyms, and Abbreviations
- **FYP:** Final Year Project
- **SRS:** Software Requirements Specification
- **RBAC:** Role-Based Access Control
- **JWT:** JSON Web Token
- **PKR:** Pakistani Rupee (Currency code)
- **POS:** Point of Sale
- **ORM:** Object-Relational Mapping (Prisma)
- **REST:** Representational State Transfer
- **NFR:** Non-Functional Requirement
- **FR:** Functional Requirement

---

## 2. Overall Description

### 2.1 Product Perspective
SalonCraft operates as a modern cloud-native Software-as-a-Service (SaaS) application employing a decoupled 3-tier architecture:
1. **Presentation Layer:** React 18, TypeScript, Tailwind CSS, and Vite.
2. **Application / Business Logic Layer:** Node.js, Express.js REST API with Zod validation.
3. **Data Layer:** PostgreSQL relational database accessed through Prisma ORM with connection pooling.

```mermaid
graph TD
    Client["Client Devices (Browser / Mobile / Desktop)"]
    CDN["Vercel CDN / Frontend Edge"]
    Backend["Node.js / Express API Service (Render)"]
    DB[("Managed PostgreSQL 16 (Render)")]
    AI["Google Gemini 1.5 Flash API"]
    Storage["Cloudinary Media CDN"]

    Client -->|HTTPS / WSS| CDN
    CDN -->|Reverse Proxy / REST| Backend
    Backend -->|Prisma Connection Pool| DB
    Backend -->|REST API / Token Auth| AI
    Backend -->|HTTPS SDK| Storage
```

### 2.2 User Classes and Personas

| Role | Description | Privilege Level |
|------|-------------|-----------------|
| **Super Admin** | Platform owner maintaining tenant compliance, system health, and global analytics. | Level 4 (Global Access) |
| **Salon Owner / Manager** | Tenant administrator configuring services, staff, work hours, commission rules, and viewing financial reports. | Level 3 (Tenant Scoped) |
| **Staff Member** | Stylist, barber, or technician managing assigned appointments, personal work shifts, and viewing personal commission slips. | Level 2 (User/Tenant Scoped) |
| **Customer** | End-user discovering salons, booking appointments, reviewing completed services, and interacting with the AI beauty concierge. | Level 1 (Public / Client Scoped) |

---

## 3. Specific Functional Requirements (FR)

### Module 1: Authentication & Identity Management
- **FR-01.1 (Registration):** The system shall allow Customers and Salon Owners to register using unique email addresses, full names, phone numbers, and secure passwords (minimum 8 characters, requiring mixed alphanumeric and special characters).
- **FR-01.2 (Authentication):** The system shall authenticate users via bcrypt hashed credentials ($cost \ge 12$) and issue dual JWT tokens:
  - Short-lived Access Token (15 minutes).
  - Cryptographically secure, rotating Refresh Token (7 days) stored in the PostgreSQL `refresh_tokens` database table.
- **FR-01.3 (RBAC Enforcement):** All API endpoints must enforce role checks via middleware. Unauthorized requests must return HTTP 401 (Unauthenticated) or HTTP 403 (Forbidden).
- **FR-01.4 (Profile & Password Updates):** Authenticated users shall be able to update their profile and change their password with current credential verification.

### Module 2: Salon & Multi-Tenant Management
- **FR-02.1 (Tenant Onboarding):** Salon Owners can register salon profiles with business name, slug, address, city, contact info, business hours, and branding images.
- **FR-02.2 (Multi-Tenancy Isolation):** Every operational record (services, appointments, commissions, staff, payments) must include a foreign key `salonId`. All queries must filter by `salonId` to guarantee tenant isolation.
- **FR-02.3 (Super Admin Control):** The Super Admin can view all registered businesses, view system-wide stats, and suspend/activate tenant accounts.

### Module 3: Service Catalogue Management
- **FR-03.1 (Service CRUD):** Salon Owners can create, update, and soft-delete services with fields: name, category, price (in PKR), duration (in minutes), and description.
- **FR-03.2 (Service Pricing Integrity):** Service prices must be non-negative numeric values. Soft deletion (`isActive: false`) must preserve historic appointment records intact.

### Module 4: Staff & Scheduling Management
- **FR-04.1 (Employee Profiles):** Owners can recruit staff by email, assigning custom role titles and base commission percentages.
- **FR-04.2 (Shift Schedules):** Owners can define weekly operating schedules (Monday–Sunday) with opening and closing times for each staff member.
- **FR-04.3 (Service Assignment):** Staff members can be linked to specific services they are qualified to perform (`StaffService` model) with optional service-level commission overrides.

### Module 5: Appointment Booking & Real-Time Slot Generation
- **FR-05.1 (Conflict-Free Slot Generation):** The slot generator algorithm must compute available appointment windows by subtracting:
  1. Operating hours boundaries from `StaffSchedule`.
  2. Confirmed and in-progress overlapping bookings from `Appointment`.
  3. Buffer gaps and service duration requirements.
- **FR-05.2 (Double-Booking Prevention):** The database transaction must check for temporal overlap before inserting an appointment record:
  $$\text{Overlap} \iff (\text{start}_A < \text{end}_B) \land (\text{end}_A > \text{start}_B)$$
- **FR-05.3 (Lifecycle State Machine):** Appointment statuses follow strict transitions:
  $$\text{PENDING} \longrightarrow \text{CONFIRMED} \longrightarrow \text{COMPLETED} \quad \text{or} \quad \text{CANCELLED} / \text{NO\_SHOW}$$

### Module 6: Financial Commission Calculation Engine
- **FR-06.1 (Arbitrary Precision Arithmetic):** All monetary operations must utilize `Decimal.js` (20-digit precision) to eliminate IEEE 754 floating-point inaccuracies.
- **FR-06.2 (Hierarchical Rule Resolution):** When an appointment reaches `COMPLETED` status, the commission rate is resolved using strict priority:
  1. *Priority 1:* Staff-specific + Service-specific rule (`salonId`, `staffId`, `serviceId`).
  2. *Priority 2:* Staff-specific default rule (`salonId`, `staffId`, `serviceId = null`).
  3. *Priority 3:* Staff-service override (`StaffService.commissionOverride`).
  4. *Priority 4:* Salon default rule (`salonId`, `staffId = null`, `serviceId = null`).
  5. *Priority 5:* Staff profile fallback (`SalonStaff.commissionRate`).
- **FR-06.3 (Idempotency):** Commission creation is idempotent using a unique constraint on `appointmentId`. Re-invoking calculation for an already processed appointment must return without modifying or duplicating records.
- **FR-06.4 (Approval Workflow):** Commissions are created in `PENDING` state and transition through `APPROVED` to `PAID` via salon manager approval.

### Module 7: Payment Management (POS)
- **FR-07.1 (Transaction Recording):** System records payment methods (CASH, CARD, ONLINE, BANK_TRANSFER) linked to appointments.
- **FR-07.2 (Refund Processing):** Completed payments can be refunded, automatically reverting appointment payment status and recording audit metadata.

### Module 8: AI-Powered Beauty Concierge & Analytics (Gemini)
- **FR-08.1 (Context-Aware Chat):** Customer and salon context is injected into Google Gemini 1.5 Flash system prompts to suggest services, aftercare routines, and answer salon FAQs.
- **FR-08.2 (Safety & Financial Guardrails):** The AI module operates strictly in advisory capacity. The AI is structurally incapable of altering database records, booking appointments, or approving commissions directly without explicit API actions.

---

## 4. Non-Functional Requirements (NFR)

### 4.1 Performance Requirements
- **NFR-01 (API Latency):** 95% of read requests must complete in $< 150\text{ ms}$ under nominal load (100 concurrent users).
- **NFR-02 (Slot Generation):** Available slot computation for any 14-day window must execute in $< 80\text{ ms}$.

### 4.2 Security & Data Protection
- **NFR-03 (Encryption):** All network communication must be secured using TLS 1.3 (HTTPS / WSS). Passwords hashed using bcrypt (12 rounds).
- **NFR-04 (Token Hygiene):** JWT tokens signed with SHA-256 HMAC. Refresh tokens revoked and rotated on every token refresh cycle.
- **NFR-05 (OWASP Mitigations):** Protection against SQL Injection (parameterized Prisma queries), XSS (sanitized React DOM and Helmet CSP), and Brute Force (rate limiting 500 requests per 15 minutes per IP).

### 4.3 Reliability & Availability
- **NFR-06 (Uptime):** Target 99.9% uptime leveraging Vercel edge network and Render auto-healing instances.
- **NFR-07 (Data Integrity):** PostgreSQL ACID transactions for multi-record operations (e.g. appointment completion $\rightarrow$ commission generation $\rightarrow$ audit logging).

### 4.4 Usability & Accessibility
- **NFR-08 (Mobile First):** Responsive viewport compliance (320px mobile to 4K desktop).
- **NFR-09 (Design Consistency):** Design system anchored on Deep Purple (`#6B21A8`), Soft Lavender (`#EDE9FE`), Neutral Grays, and Amber Gold (`#D97706`) accents.

---

## 5. Traceability Matrix

| Requirement ID | Module | Priority | Architectural Component | Verification Method |
|----------------|--------|----------|-------------------------|---------------------|
| FR-01.1 | Auth | High | `auth.controller.ts`, Zod Schema | Unit & Integration Test |
| FR-01.2 | Auth | High | `jwt.ts`, `bcrypt.ts` | Unit Test |
| FR-02.2 | Multi-Tenancy | Critical | Prisma Middleware, `auth.middleware.ts` | Integration Test |
| FR-05.1 | Bookings | Critical | `appointments.service.ts` | Automated Slot Unit Test |
| FR-05.2 | Bookings | Critical | PostgreSQL Range Check | Concurrency Test |
| FR-06.1 | Commissions | Critical | `decimal.ts`, `decimal.js` | Unit Tests (12 Test Cases) |
| FR-06.2 | Commissions | Critical | `commissions.service.ts` | Hierarchical Priority Tests |
| FR-08.1 | AI | Medium | `ai.service.ts`, Gemini SDK | Mocked API Tests |
