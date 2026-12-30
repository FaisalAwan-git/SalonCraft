# SalonCraft – Database Design, Data Dictionary & Wireframe Specifications
## University Final Year Project (FYP) · Week 4 Academic Deliverable
**Standard:** Relational Normalization (3NF/BCNF) & UI/UX Interaction Standards  
**Project:** SalonCraft – All-in-One Booking, Staff Scheduling & Commission App  
**Authors:** Final Year Engineering Team  
**Supervisor Review Date:** Academic Week 4  

---

## 1. Database Architecture & Entity Relationship Diagram (ERD)

### 1.1 Complete Physical Relational Model
The database consists of 14 normalized entities structured to ensure referential integrity, tenant isolation, and auditability.

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : has
    USERS ||--o{ SALONS : owns
    USERS ||--o{ SALON_STAFF : employs
    USERS ||--o{ APPOINTMENTS : books
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ REVIEWS : writes
    USERS ||--o{ AUDIT_LOGS : performs

    SALONS ||--o{ SALON_STAFF : contains
    SALONS ||--o{ SERVICES : offers
    SALONS ||--o{ APPOINTMENTS : manages
    SALONS ||--o{ STAFF_SCHEDULES : configures
    SALONS ||--o{ COMMISSION_RULES : sets
    SALONS ||--o{ COMMISSION_RECORDS : generates
    SALONS ||--o{ PAYMENTS : accepts
    SALONS ||--o{ REVIEWS : collects

    SALON_STAFF ||--o{ STAFF_SERVICES : qualified_for
    SALON_STAFF ||--o{ APPOINTMENTS : conducts
    SALON_STAFF ||--o{ STAFF_SCHEDULES : assigned
    SALON_STAFF ||--o{ COMMISSION_RULES : targets
    SALON_STAFF ||--o{ COMMISSION_RECORDS : earns

    SERVICES ||--o{ STAFF_SERVICES : assigned_to
    SERVICES ||--o{ APPOINTMENTS : booked_in
    SERVICES ||--o{ COMMISSION_RULES : governed_by

    APPOINTMENTS ||--o| COMMISSION_RECORDS : produces
    APPOINTMENTS ||--o| PAYMENTS : pays
    APPOINTMENTS ||--o| REVIEWS : evaluated_by
```

---

## 2. Formal Relational Normalization Proof

### 2.1 First Normal Form (1NF)
- **Criterion:** All entity attributes are atomic; no repeating groups or arrays stored in single columns.
- **Verification:** Services, staff assignments, business schedules, and payments are decomposed into distinct relational tables (`StaffService`, `StaffSchedule`, `Payment`). No delimited strings (e.g. `"Haircut,Beard"`) are stored in columns.

### 2.2 Second Normal Form (2NF)
- **Criterion:** The schema is in 1NF, and every non-key attribute is fully functionally dependent on the primary key (no partial dependencies on composite keys).
- **Verification:** Junction tables such as `StaffService` use a composite unique constraint `(staffId, serviceId)`, where attributes (`commissionOverride`, `customDurationMinutes`) depend on the whole composite key, while primary keys for all entities are UUID synthetic keys (`id`).

### 2.3 Third Normal Form (3NF)
- **Criterion:** The schema is in 2NF, and no transitive functional dependencies exist (non-key attributes do not depend on other non-key attributes).
- **Verification:** 
  - Customer contact details are stored strictly in `User` and referenced via `customerId`, avoiding duplicate storage in `Appointment`.
  - Commission rates are snapshot into `CommissionRecord` at calculation time (`commissionRate`, `serviceAmount`, `commissionAmount`, `salonRevenue`) to preserve historical accounting integrity without depending transitively on mutable rule records.

### 2.4 Boyce-Codd Normal Form (BCNF)
- **Criterion:** For every functional dependency $X \rightarrow Y$, $X$ must be a superkey.
- **Verification:** All functional dependencies in the schema have candidate keys as their determinants.

---

## 3. Comprehensive Data Dictionary (14 Models)

### Table 1: `users`
| Column Name | Data Type | Nullable | Constraints / Defaults | Description |
|-------------|-----------|----------|------------------------|-------------|
| `id` | UUID | No | Primary Key, `gen_random_uuid()` | Unique user identifier |
| `email` | VARCHAR(255) | No | Unique, Indexed | Login email address |
| `passwordHash` | VARCHAR(255) | No | — | bcrypt hashed password ($cost \ge 12$) |
| `role` | ENUM | No | Default: `'CUSTOMER'` | `'SUPER_ADMIN'`, `'OWNER'`, `'STAFF'`, `'CUSTOMER'` |
| `firstName` | VARCHAR(100) | No | — | Given name |
| `lastName` | VARCHAR(100) | No | — | Family name |
| `phone` | VARCHAR(20) | Yes | — | Contact telephone number |
| `avatarUrl` | TEXT | Yes | — | Cloudinary CDN image URL |
| `isActive` | BOOLEAN | No | Default: `true` | Account operational status |
| `isVerified` | BOOLEAN | No | Default: `false` | Email verification flag |
| `createdAt` | TIMESTAMPTZ | No | Default: `NOW()` | Timestamp of registration |
| `updatedAt` | TIMESTAMPTZ | No | Auto-update | Timestamp of last modification |

### Table 2: `salons`
| Column Name | Data Type | Nullable | Constraints / Defaults | Description |
|-------------|-----------|----------|------------------------|-------------|
| `id` | UUID | No | Primary Key, `gen_random_uuid()` | Unique salon tenant identifier |
| `ownerId` | UUID | No | FK $\rightarrow$ `users(id)` | User owning this business |
| `name` | VARCHAR(255) | No | Indexed | Public salon business name |
| `slug` | VARCHAR(255) | No | Unique, Indexed | URL-friendly slug identifier |
| `description` | TEXT | Yes | — | Promotional salon summary |
| `phone` | VARCHAR(20) | Yes | — | Business telephone |
| `email` | VARCHAR(255) | Yes | — | Business public email |
| `address` | TEXT | Yes | — | Street address |
| `city` | VARCHAR(100) | Yes | Indexed | Operational city (e.g. Lahore, Karachi) |
| `country` | VARCHAR(100) | No | Default: `'Pakistan'` | Country |
| `logoUrl` | TEXT | Yes | — | Brand logo asset |
| `coverUrl` | TEXT | Yes | — | Storefront cover banner image |
| `openingTime` | VARCHAR(5) | No | Default: `'09:00'` | Daily opening time (HH:mm) |
| `closingTime` | VARCHAR(5) | No | Default: `'21:00'` | Daily closing time (HH:mm) |
| `averageRating`| NUMERIC(3,2)| No | Default: `0.00` | Recomputed star average (1.00–5.00) |
| `reviewCount` | INTEGER | No | Default: `0` | Total verified reviews count |
| `isActive` | BOOLEAN | No | Default: `true`, Indexed | Operating status |
| `createdAt` | TIMESTAMPTZ | No | Default: `NOW()` | Onboarding timestamp |
| `updatedAt` | TIMESTAMPTZ | No | Auto-update | Modification timestamp |

### Table 3: `salon_staff`
| Column Name | Data Type | Nullable | Constraints / Defaults | Description |
|-------------|-----------|----------|------------------------|-------------|
| `id` | UUID | No | Primary Key | Staff record identifier |
| `salonId` | UUID | No | FK $\rightarrow$ `salons(id)`, Indexed | Associated salon tenant |
| `userId` | UUID | No | FK $\rightarrow$ `users(id)`, Indexed | Linked user profile |
| `role` | VARCHAR(100)| No | Default: `'Stylist'` | Custom title (e.g. "Senior Colorist") |
| `commissionRate`|NUMERIC(5,2)| No | Default: `35.00` | Fallback commission percentage |
| `bio` | TEXT | Yes | — | Staff background / specialization |
| `isActive` | BOOLEAN | No | Default: `true` | Active employment status |
| `createdAt` | TIMESTAMPTZ | No | Default: `NOW()` | Employment initiation |
| `updatedAt` | TIMESTAMPTZ | No | Auto-update | Record change timestamp |

### Table 4: `services`
| Column Name | Data Type | Nullable | Constraints / Defaults | Description |
|-------------|-----------|----------|------------------------|-------------|
| `id` | UUID | No | Primary Key | Service identifier |
| `salonId` | UUID | No | FK $\rightarrow$ `salons(id)`, Indexed | Associated salon tenant |
| `name` | VARCHAR(255) | No | Indexed | Service name (e.g. "Hydra Facial") |
| `description` | TEXT | Yes | — | Service details & steps |
| `price` | NUMERIC(10,2)| No | Check: `price >= 0` | Price in PKR |
| `duration` | INTEGER | No | Check: `duration > 0` | Required time in minutes |
| `category` | VARCHAR(100) | Yes | Indexed | Service group (Hair, Skin, Nails, etc.) |
| `imageUrl` | TEXT | Yes | — | Service photo asset |
| `isActive` | BOOLEAN | No | Default: `true`, Indexed | Available for online booking |
| `createdAt` | TIMESTAMPTZ | No | Default: `NOW()` | Creation timestamp |
| `updatedAt` | TIMESTAMPTZ | No | Auto-update | Last updated timestamp |

### Table 5: `staff_services`
| Column Name | Data Type | Nullable | Constraints / Defaults | Description |
|-------------|-----------|----------|------------------------|-------------|
| `id` | UUID | No | Primary Key | Mapping identifier |
| `staffId` | UUID | No | FK $\rightarrow$ `salon_staff(id)` | Qualified staff member |
| `serviceId` | UUID | No | FK $\rightarrow$ `services(id)` | Qualified service |
| `commissionOverride`|NUMERIC(5,2)| Yes | — | Service-specific commission % |
| `customDurationMinutes`|INTEGER| Yes | — | Custom duration for this stylist |
| Unique constraint: `(staffId, serviceId)` |

### Table 6: `staff_schedules`
| Column Name | Data Type | Nullable | Constraints / Defaults | Description |
|-------------|-----------|----------|------------------------|-------------|
| `id` | UUID | No | Primary Key | Schedule row identifier |
| `staffId` | UUID | No | FK $\rightarrow$ `salon_staff(id)` | Staff member |
| `salonId` | UUID | No | FK $\rightarrow$ `salons(id)` | Salon tenant |
| `dayOfWeek` | VARCHAR(10) | No | `'MONDAY'` .. `'SUNDAY'` | Working day |
| `startTime` | VARCHAR(5) | No | HH:mm format (e.g. `'10:00'`) | Shift start time |
| `endTime` | VARCHAR(5) | No | HH:mm format (e.g. `'19:00'`) | Shift end time |
| `isAvailable` | BOOLEAN | No | Default: `true` | Availability toggle |

### Table 7: `appointments`
| Column Name | Data Type | Nullable | Constraints / Defaults | Description |
|-------------|-----------|----------|------------------------|-------------|
| `id` | UUID | No | Primary Key | Appointment identifier |
| `salonId` | UUID | No | FK $\rightarrow$ `salons(id)`, Indexed | Salon where service occurs |
| `customerId`| UUID | No | FK $\rightarrow$ `users(id)`, Indexed | Client booking the service |
| `staffId` | UUID | No | FK $\rightarrow$ `salon_staff(id)`, Indexed | Assigned staff stylist |
| `serviceId` | UUID | No | FK $\rightarrow$ `services(id)` | Service to be performed |
| `startTime` | TIMESTAMPTZ | No | Indexed | Scheduled appointment start |
| `endTime` | TIMESTAMPTZ | No | Indexed | Scheduled appointment finish |
| `status` | ENUM | No | Default: `'PENDING'` | `'PENDING'`, `'CONFIRMED'`, `'COMPLETED'`, `'CANCELLED'`, `'NO_SHOW'` |
| `totalAmount`| NUMERIC(10,2)| No | — | Charged price (in PKR) |
| `paymentStatus`| ENUM | No | Default: `'PENDING'` | `'PENDING'`, `'PAID'`, `'REFUNDED'` |
| `notes` | TEXT | Yes | — | Client or stylist special notes |
| `cancelledAt`| TIMESTAMPTZ | Yes | — | Cancellation record timestamp |
| `cancelReason`| TEXT | Yes | — | Explanation if cancelled |
| `createdAt` | TIMESTAMPTZ | No | Default: `NOW()` | Booking creation timestamp |
| `updatedAt` | TIMESTAMPTZ | No | Auto-update | Record modification timestamp |

### Table 8: `commission_rules`
| Column Name | Data Type | Nullable | Constraints / Defaults | Description |
|-------------|-----------|----------|------------------------|-------------|
| `id` | UUID | No | Primary Key | Rule identifier |
| `salonId` | UUID | No | FK $\rightarrow$ `salons(id)`, Indexed | Salon tenant |
| `staffId` | UUID | Yes | FK $\rightarrow$ `salon_staff(id)` | Optional staff target |
| `serviceId` | UUID | Yes | FK $\rightarrow$ `services(id)` | Optional service target |
| `type` | ENUM | No | Default: `'PERCENTAGE'` | `'PERCENTAGE'` or `'FIXED'` |
| `value` | NUMERIC(10,2)| No | — | Percentage rate or flat amount |
| `isActive` | BOOLEAN | No | Default: `true` | Rule active status |
| `createdAt` | TIMESTAMPTZ | No | Default: `NOW()` | Rule registration |

### Table 9: `commission_records`
| Column Name | Data Type | Nullable | Constraints / Defaults | Description |
|-------------|-----------|----------|------------------------|-------------|
| `id` | UUID | No | Primary Key | Commission record identifier |
| `appointmentId`| UUID | No | Unique, FK $\rightarrow$ `appointments(id)` | Linked completed booking |
| `staffId` | UUID | No | FK $\rightarrow$ `salon_staff(id)`, Indexed | Staff recipient |
| `salonId` | UUID | No | FK $\rightarrow$ `salons(id)`, Indexed | Salon tenant |
| `serviceAmount`| NUMERIC(10,2)| No | — | Gross service fee (PKR) |
| `commissionRate`|NUMERIC(5,2)| No | — | Applied commission percentage |
| `commissionAmount`|NUMERIC(10,2)|No| — | Exact payout to staff (PKR) |
| `salonRevenue`| NUMERIC(10,2)| No | — | Net retained salon revenue (PKR) |
| `status` | ENUM | No | Default: `'PENDING'` | `'PENDING'`, `'APPROVED'`, `'PAID'` |
| `calculatedAt`| TIMESTAMPTZ | No | Default: `NOW()` | Calculation timestamp |
| `approvedAt` | TIMESTAMPTZ | Yes | — | Manager approval timestamp |
| `paidAt` | TIMESTAMPTZ | Yes | — | Payment settlement timestamp |

### Table 10: `payments`
| Column Name | Data Type | Nullable | Constraints / Defaults | Description |
|-------------|-----------|----------|------------------------|-------------|
| `id` | UUID | No | Primary Key | Transaction identifier |
| `appointmentId`| UUID | No | Unique, FK $\rightarrow$ `appointments(id)` | Paid appointment |
| `salonId` | UUID | No | FK $\rightarrow$ `salons(id)`, Indexed | Salon tenant |
| `amount` | NUMERIC(10,2)| No | Check: `amount > 0` | Paid sum (PKR) |
| `method` | ENUM | No | `'CASH'`, `'CARD'`, `'ONLINE'`, `'BANK_TRANSFER'` | Payment channel |
| `status` | ENUM | No | Default: `'COMPLETED'` | `'COMPLETED'`, `'REFUNDED'`, `'FAILED'` |
| `transactionRef`|VARCHAR(255)|Yes| — | External receipt or gateway reference |
| `notes` | TEXT | Yes | — | POS cashier notes |
| `paidAt` | TIMESTAMPTZ | No | Default: `NOW()` | Payment time |

### Table 11: `notifications`
| Column Name | Data Type | Nullable | Constraints / Defaults | Description |
|-------------|-----------|----------|------------------------|-------------|
| `id` | UUID | No | Primary Key | Notification identifier |
| `userId` | UUID | No | FK $\rightarrow$ `users(id)`, Indexed | Recipient user |
| `type` | VARCHAR(50) | No | Indexed | `'BOOKING_CONFIRMED'`, `'CANCELLED'`, etc. |
| `title` | VARCHAR(255) | No | — | Headline |
| `message` | TEXT | No | — | Notification body content |
| `metadata` | JSONB | Yes | Default: `'{}'` | Contextual identifiers |
| `isRead` | BOOLEAN | No | Default: `false`, Indexed | Read state |
| `readAt` | TIMESTAMPTZ | Yes | — | Timestamp when opened |
| `createdAt` | TIMESTAMPTZ | No | Default: `NOW()` | Creation timestamp |

### Table 12: `reviews`
| Column Name | Data Type | Nullable | Constraints / Defaults | Description |
|-------------|-----------|----------|------------------------|-------------|
| `id` | UUID | No | Primary Key | Review identifier |
| `appointmentId`| UUID | No | Unique, FK $\rightarrow$ `appointments(id)` | Verified booking |
| `customerId`| UUID | No | FK $\rightarrow$ `users(id)` | Reviewer |
| `salonId` | UUID | No | FK $\rightarrow$ `salons(id)`, Indexed | Reviewed salon |
| `staffId` | UUID | Yes | FK $\rightarrow$ `salon_staff(id)` | Stylist reviewed |
| `rating` | SMALLINT | No | Check: `rating BETWEEN 1 AND 5` | Star rating |
| `comment` | TEXT | Yes | — | Customer feedback prose |
| `isPublished`| BOOLEAN | No | Default: `true` | Public visibility flag |
| `ownerReply` | TEXT | Yes | — | Salon management response |
| `ownerRepliedAt`|TIMESTAMPTZ | Yes | — | Reply timestamp |
| `createdAt` | TIMESTAMPTZ | No | Default: `NOW()` | Submission timestamp |

### Table 13: `refresh_tokens`
| Column Name | Data Type | Nullable | Constraints / Defaults | Description |
|-------------|-----------|----------|------------------------|-------------|
| `id` | UUID | No | Primary Key | Token row identifier |
| `userId` | UUID | No | FK $\rightarrow$ `users(id)`, Indexed | Token owner |
| `token` | VARCHAR(500) | No | Unique, Indexed | Hashed refresh token |
| `expiresAt` | TIMESTAMPTZ | No | Indexed | Expiration date |
| `isRevoked` | BOOLEAN | No | Default: `false` | Revocation status |
| `createdAt` | TIMESTAMPTZ | No | Default: `NOW()` | Issuance timestamp |

### Table 14: `audit_logs`
| Column Name | Data Type | Nullable | Constraints / Defaults | Description |
|-------------|-----------|----------|------------------------|-------------|
| `id` | UUID | No | Primary Key | Audit entry identifier |
| `userId` | UUID | Yes | FK $\rightarrow$ `users(id)` | Acting user |
| `salonId` | UUID | Yes | FK $\rightarrow$ `salons(id)`, Indexed | Context salon |
| `action` | VARCHAR(100) | No | Indexed | e.g. `'COMMISSION_APPROVED'` |
| `entity` | VARCHAR(100) | No | e.g. `'CommissionRecord'` | Target model |
| `entityId` | UUID | Yes | — | Primary key of target |
| `oldValues` | JSONB | Yes | — | State before mutation |
| `newValues` | JSONB | Yes | — | State after mutation |
| `ipAddress` | VARCHAR(45) | Yes | — | Client IPv4/IPv6 |
| `createdAt` | TIMESTAMPTZ | No | Default: `NOW()` | Action timestamp |

---

## 4. UI Wireframes & Layout Specifications

### 4.1 Global Layout Blueprint (Owner & Admin Dashboard)
```
+-------------------------------------------------------------------------------+
| [Scissors] SalonCraft (Owner)     [Search...]    (Bell) [Admin: Ayesha v]     |
+-------------------+-----------------------------------------------------------+
| [Dashboard]       |  Business Analytics & Intelligence       [30 Days v] (R) |
| [Appointments]    +-----------------------------------------------------------+
| [Staff]           |  [Gross Sales]   [Bookings]   [Staff Comm]   [Net Profit] |
| [Services]        |   ₨ 455,000         131         ₨ 159,250      ₨ 295,750  |
| [Commissions]     +-----------------------------------------------------------+
| [Analytics] *     |  Revenue & Commission Timeline (Recharts AreaChart)       |
|                   |  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~  |
|                   +-----------------------------+-----------------------------+
|                   |  Top Services               |  Staff Contribution (Bars)  |
| [Settings]        |  1. Haircut      ₨ 84,000   |  Zara Stylist    ₨ 154,000  |
| [Sign Out]        |  2. Keratin      ₨ 144,000  |  Hamza Barber    ₨ 132,000  |
+-------------------+-----------------------------+-----------------------------+
```

### 4.2 Multi-Step Customer Booking Flow (`/salons/:id/book`)
```
+-------------------------------------------------------------------------------+
|  < Back   Book Appointment at Toni & Guy Gulberg                              |
+-------------------------------------------------------------------------------+
|  (1) Service ====> (2) Staff ====> (3) Date & Time ====> (4) Confirm           |
+-------------------------------------------------------------------------------+
|  [Step 3: Date & Time]                                                        |
|                                                                               |
|  Select Date:                                                                 |
|  +-------+  +-------+  +-------+  +-------+  +-------+  +-------+             |
|  | Today |  |  Fri  |  |  Sat  |  |  Sun  |  |  Mon  |  |  Tue  |             |
|  |  17   |  |  18   |  |  19   |  |  20   |  |  21   |  |  22   |             |
|  +-------+  +-------+  +-------+  +-------+  +-------+  +-------+             |
|                                                                               |
|  Available Times on Friday, November 18:                                      |
|  [ 10:00 AM ]  [ 10:30 AM ]  [ 11:00 AM ]  [ 11:30 AM ]  [ 01:00 PM ]         |
|  [ 02:00 PM ]  [ 02:30 PM ]  [ 03:00 PM ]  [ 04:00 PM ]  [ 04:30 PM ]         |
|                                                                               |
|  [ < Back ]                                           [ Continue > ]          |
+-------------------------------------------------------------------------------+
```

### 4.3 Commission Approval & Payout Grid (`/commissions`)
```
+-------------------------------------------------------------------------------+
|  Commission Management                              [Summary] [Records]       |
+-------------------------------------------------------------------------------+
|  [All]  [Pending]  [Approved]  [Paid]        [✓ Approve 3 Selected]           |
+----+-------------+--------------------+------------+--------+--------+--------+
| [x]| Staff       | Service / Client   | Date       | Amount | Comm % | Payout |
+----+-------------+--------------------+------------+--------+--------+--------+
| [x]| Zara S.     | Balayage / Sara    | Nov 14     | ₨12000 | 40%    | ₨ 4800 |
| [x]| Hamza M.    | Royal Shave / Ali  | Nov 14     | ₨ 2500 | 35%    | ₨  875 |
| [ ]| Sana C.     | Hair Color / Hina  | Nov 13     | ₨ 8000 | 35%    | ₨ 2800 |
+----+-------------+--------------------+------------+--------+--------+--------+
```
