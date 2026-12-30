# SalonCraft – System Architecture & High-Level Design (SAD)
## University Final Year Project (FYP) · Week 3 Academic Deliverable
**Standard:** C4 Architectural Model & IEEE 1471 / ISO/IEC/IEEE 42010  
**Project:** SalonCraft – All-in-One Booking, Staff Scheduling & Commission App  
**Authors:** Final Year Engineering Team  
**Supervisor Review Date:** Academic Week 3  

---

## 1. Architectural Representation: The C4 Model

### 1.1 Level 1: System Context Diagram
The System Context diagram illustrates SalonCraft in relation to its diverse users and external systems.

```mermaid
graph TD
    Cust["Customer<br/>(Web / Mobile Browser)"]
    Owner["Salon Owner / Manager<br/>(Desktop / Tablet)"]
    Staff["Salon Staff / Stylist<br/>(Mobile / Tablet)"]
    Admin["Super Admin<br/>(Desktop)"]

    SC["<b>SalonCraft Platform</b><br/>All-in-One Booking, Scheduling & Commission SaaS"]

    Gemini["Google Gemini 1.5 Flash API<br/>(AI Beauty & Insights)"]
    Cloudinary["Cloudinary CDN<br/>(Media Asset Management)"]
    Mail["Email Gateway (SMTP / Resend)<br/>(Notification Services)"]

    Cust -->|Books appointments, reviews salons| SC
    Owner -->|Manages salon, staff, pricing, commissions| SC
    Staff -->|Views schedules, appointments & commissions| SC
    Admin -->|Oversees platform compliance & analytics| SC

    SC -->|Generates recommendations & chat responses| Gemini
    SC -->|Uploads / serves salon & staff imagery| Cloudinary
    SC -->|Sends confirmation & cancellation emails| Mail
```

---

### 1.2 Level 2: Container Diagram
The Container diagram details the high-level technical runtime boundaries, protocols, and data stores.

```mermaid
graph LR
    subgraph ClientBrowser["Client Environment"]
        SPA["<b>Single-Page Application (SPA)</b><br/>React 18, Vite, TypeScript, Tailwind CSS<br/>Client-side state, Axios HTTP client"]
    end

    subgraph CloudHosting["Cloud Infrastructure (Render & Vercel)"]
        VercelCDN["<b>Edge CDN (Vercel)</b><br/>Static asset distribution, SSL termination, rewrites"]
        ExpressApp["<b>API Application Server (Render)</b><br/>Node.js 20, Express, TypeScript<br/>RESTful API, JWT Auth, Zod Validation"]
        PostgresDB[("<b>Database (Render Managed)</b><br/>PostgreSQL 16 Relational Store<br/>ACID Transactions, Indices, Foreign Keys")]
    end

    subgraph ExternalSaaS["Third-Party APIs"]
        GeminiAPI["Google Gemini AI API"]
        CloudinaryCDN["Cloudinary Media Storage"]
    end

    SPA -->|HTTPS / REST API JSON| ExpressApp
    VercelCDN -.->|Serves compiled JS/CSS bundles| SPA
    ExpressApp -->|Connection Pool via Prisma ORM| PostgresDB
    ExpressApp -->|HTTPS SDK| GeminiAPI
    ExpressApp -->|HTTPS SDK| CloudinaryCDN
```

---

### 1.3 Level 3: Component Diagram (Backend API Server)
The Component diagram outlines internal modular decomposition within the Express API application layer.

```mermaid
graph TD
    subgraph ExpressServer["Express API Server (`/api/v1`)"]
        Router["Express Routing Engine"]
        AuthMid["Auth & RBAC Middleware<br/>(JWT verification, role guards)"]
        ValMid["Validation Middleware<br/>(Zod schema parser)"]

        AuthMod["Auth Module<br/>(Register, Login, Token Rotation)"]
        SalonMod["Salon & Services Module<br/>(Multi-tenant catalogue)"]
        ApptMod["Appointment Module<br/>(Slot generator, double-booking guard)"]
        CommMod["Commission Module<br/>(Decimal.js rule hierarchy engine)"]
        PayMod["Payments Module<br/>(Transaction logs, status updates)"]
        AiMod["AI Concierge Module<br/>(Gemini contextual prompt builder)"]
        NotifMod["Notification Module<br/>(In-app alerts & webhooks)"]

        PrismaClient["Prisma ORM Client & Repository"]
    end

    Router --> AuthMid
    AuthMid --> ValMid
    ValMid --> AuthMod
    ValMid --> SalonMod
    ValMid --> ApptMod
    ValMid --> CommMod
    ValMid --> PayMod
    ValMid --> AiMod
    ValMid --> NotifMod

    ApptMod -->|On COMPLETED| CommMod
    ApptMod -->|On booking changes| NotifMod
    PayMod -->|Updates paymentStatus| ApptMod

    AuthMod --> PrismaClient
    SalonMod --> PrismaClient
    ApptMod --> PrismaClient
    CommMod --> PrismaClient
    PayMod --> PrismaClient
    NotifMod --> PrismaClient
```

---

## 2. Multi-Tenant Architectural Pattern

SalonCraft utilizes the **Shared Database, Shared Schema with Tenant Discriminator** pattern. This pattern is optimal for SMB SaaS scaling, cost efficiency, and consolidated database indexing.

### Tenant Isolation Strategy
1. **Tenant Identifier (`salonId`):** Every tenant-scoped entity (`SalonStaff`, `Service`, `Appointment`, `CommissionRule`, `CommissionRecord`, `Payment`) carries a mandatory `salonId` foreign key.
2. **Access Control Layer:** The `requireRole` and salon access check middlewares ensure a user who is not a `SUPER_ADMIN` can only read or write records matching their assigned `salonId`.
3. **Database-Level Compound Indexing:** All primary operational tables maintain compound indexes:
   ```sql
   CREATE INDEX "appointments_salonId_startTime_idx" ON "appointments"("salonId", "startTime");
   CREATE INDEX "commission_records_salonId_staffId_idx" ON "commission_records"("salonId", "staffId");
   CREATE INDEX "services_salonId_isActive_idx" ON "services"("salonId", "isActive");
   ```

---

## 3. End-to-End Sequence Diagrams

### 3.1 Appointment Booking Sequence
```mermaid
sequenceDiagram
    autonumber
    actor Customer
    participant Frontend as React Frontend
    participant API as Express API
    participant DB as PostgreSQL (Prisma)
    participant Staff as Staff Member

    Customer->>Frontend: Selects Salon, Service & Date
    Frontend->>API: GET /appointments/slots?salonId=&staffId=&serviceId=&date=
    API->>DB: Query StaffSchedule + Overlapping Appointments
    DB-->>API: Active shift & busy intervals
    API->>API: Compute conflict-free time slots
    API-->>Frontend: 200 OK (Array of available HH:mm slots)
    
    Customer->>Frontend: Selects slot & clicks "Confirm Booking"
    Frontend->>API: POST /appointments (Payload with startTime, serviceId, staffId)
    API->>DB: BEGIN TRANSACTION (Overlap Verification)
    alt Time Slot Already Taken
        DB-->>API: Conflicting appointment found
        API-->>Frontend: 409 Conflict ("Slot occupied")
    else Slot Available
        API->>DB: INSERT into Appointment (status: 'PENDING')
        API->>DB: INSERT into Notification (Customer & Staff alerts)
        API->>DB: COMMIT TRANSACTION
        DB-->>API: Appointment record
        API-->>Frontend: 201 Created (Appointment object)
        Frontend-->>Customer: Displays Booking Confirmation Screen
    end
```

### 3.2 Commission Calculation Execution Sequence
```mermaid
sequenceDiagram
    autonumber
    actor Owner
    participant API as Appointments Controller
    participant Engine as Commissions Engine (Decimal.js)
    participant DB as PostgreSQL (Prisma)

    Owner->>API: PATCH /appointments/:id/status { status: 'COMPLETED' }
    API->>DB: Update Appointment status to 'COMPLETED'
    API->>Engine: calculateForAppointment(appointmentId, salonId)
    
    Engine->>DB: Check existing CommissionRecord (Idempotency check)
    alt Record Exists
        DB-->>Engine: Record found
        Engine-->>API: Return silently (Prevent duplicate commission)
    else Record Does Not Exist
        Engine->>DB: Fetch Appointment + Staff + Active CommissionRules
        DB-->>Engine: Relational Data
        Engine->>Engine: Resolve Rule Priority:
        Note over Engine: 1. Staff + Service Rule<br/>2. Staff-Only Rule<br/>3. StaffService Override<br/>4. Salon Default Rule<br/>5. Staff commissionRate Fallback
        Engine->>Engine: Decimal.js Exact Monetary Computation:
        Note over Engine: commissionAmount = serviceAmount * (rate / 100)<br/>salonRevenue = serviceAmount - commissionAmount
        Engine->>DB: INSERT into CommissionRecord (status: 'PENDING')
        DB-->>Engine: Created record
        Engine-->>API: Commission persisted
    end
    API-->>Owner: 200 OK (Updated Appointment & Commission status)
```

---

## 4. Security Architecture

### 4.1 Dual JWT Token Lifecycle
```mermaid
graph TD
    Login["Client Login Credentials (email + password)"]
    Verify["bcrypt.compare(password, passwordHash)"]
    Generate["Generate Token Pair:<br/>- Access Token (15m, signed with JWT_SECRET)<br/>- Refresh Token (7d, UUIDv4 hashed in DB)"]
    ClientStorage["Client Memory & Secure Storage"]

    Login --> Verify
    Verify -->|Valid| Generate
    Generate --> ClientStorage

    subgraph RequestCycle["Protected Request Cycle"]
        Req["API Request + Header: Authorization Bearer {AccessToken}"]
        AuthMid["Verify JWT Signature & Expiry"]
        Allow["Allow Request Processing"]
        Expire["Token Expired (401)"]
        RefreshReq["POST /auth/refresh with RefreshToken"]
        Rotate["Revoke old Refresh Token, Generate new Token Pair"]
    end

    ClientStorage --> Req
    Req --> AuthMid
    AuthMid -->|Valid| Allow
    AuthMid -->|Expired| Expire
    Expire --> RefreshReq
    RefreshReq --> Rotate
    Rotate --> ClientStorage
```

### 4.2 Financial Arithmetic Safety Specification
Standard IEEE 754 floating point numbers in JavaScript present precision hazards:
$$0.1 + 0.2 = 0.30000000000000004$$
In financial commission calculations, cumulative rounding errors cause cash balance discrepancies. 
**SalonCraft Rule:** All financial calculations strictly use the `Decimal.js` library:
```typescript
import Decimal from 'decimal.js';

Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

export function calculateCommission(amount: Decimal, ratePercentage: Decimal): Decimal {
  return amount.times(ratePercentage).dividedBy(100);
}

export function calculateSalonRevenue(amount: Decimal, commission: Decimal): Decimal {
  return amount.minus(commission);
}
```
All database values are stored as `Decimal(12, 2)` (supporting amounts up to PKR 9,999,999,999.99).
