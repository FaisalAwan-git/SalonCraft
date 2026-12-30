# SalonCraft – Week 1 Deliverables
### Final Year Project | University Submission
**Project Title:** SalonCraft – All-in-One Booking, Staff Scheduling & Commission App
**Submission Date:** Week 1
**Author:** [Student Name]
**Supervisor:** [Supervisor Name]

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Problem Statement](#2-problem-statement)
3. [Stakeholder Analysis](#3-stakeholder-analysis)
4. [User Personas](#4-user-personas)
5. [Operational Pain Points](#5-operational-pain-points)
6. [MVP Feature Definition](#6-mvp-feature-definition)
7. [Competitive Analysis](#7-competitive-analysis)
8. [Success Metrics](#8-success-metrics)
9. [Scope Definition](#9-scope-definition)

---

## 1. Executive Summary

**SalonCraft** is a full-stack, multi-tenant web application designed to digitise and streamline the daily operations of salons and barbershops — with a primary focus on emerging markets such as Pakistan. The platform consolidates four critical operational workflows into a single, unified interface: **online appointment booking**, **staff scheduling**, **commission & payroll calculation**, and **business analytics**.

The beauty and grooming industry in Pakistan is a rapidly growing sector, estimated to be worth over PKR 150 billion, yet it remains largely undigitised. The overwhelming majority of salons — from single-chair barbershops in Karachi to multi-staff beauty lounges in Lahore — still rely on paper appointment books, WhatsApp messages, and verbal agreements with staff regarding pay. This creates a cascade of operational inefficiencies: double bookings, missed appointments, inaccurate commission payouts, no-shows, and a complete absence of data-driven business insights.

SalonCraft addresses this gap by providing salon owners with a **Software-as-a-Service (SaaS)** platform that is affordable, mobile-responsive, and tailored to local market needs. Customers benefit from a seamless self-service booking portal where they can view real-time staff availability, compare service prices, and book their preferred stylist or barber at any hour — without needing to call.

The core technical stack centres on a **Node.js/Express** backend with **JWT-based authentication** and **Role-Based Access Control (RBAC)**, a **React** frontend, and a **PostgreSQL** relational database. An AI assistant is planned for a later phase to provide smart scheduling suggestions and revenue forecasting.

This document constitutes the Week 1 deliverable, covering the problem domain, stakeholder landscape, user personas, MVP scope, and competitive positioning of SalonCraft.

---

## 2. Problem Statement

### 2.1 Background

The personal grooming industry is a service-intensive sector where customer experience, staff management, and operational efficiency are tightly coupled. Despite the sector's growth, independent salons and barbershops — which constitute the vast majority of businesses in this space in developing markets like Pakistan — lag significantly behind in adopting digital tools. This is not purely a matter of cost; it reflects a lack of accessible, locally appropriate solutions.

### 2.2 Core Problem

> **Independent salons and barbershops in developing markets suffer from severe operational inefficiencies arising from manual, disconnected, and error-prone business processes — leading to lost revenue, poor customer retention, and unscalable growth.**

### 2.3 Specific Pain Points

| Pain Point | Description | Business Impact |
|---|---|---|
| **Missed appointments** | Bookings taken via phone or WhatsApp are frequently lost or forgotten | Estimated 10–15% revenue leakage per month |
| **Double bookings** | No centralised calendar leads to two clients booked at the same time for the same stylist | Customer dissatisfaction, reputation damage |
| **Manual commission calculations** | Owners calculate staff pay manually using notebooks at month-end | Errors, disputes, and 2–4 hours of unproductive owner time monthly |
| **No real-time availability** | Customers cannot check whether their preferred staff member is on shift | Wasted visits, frustration, switch to competitors |
| **No digital record-keeping** | Service history, customer data, and revenue figures are not stored digitally | No ability to analyse trends or make data-driven decisions |
| **High no-show rate** | No automated reminder system for upcoming appointments | 10–20% no-show rates, idle staff time |
| **Ad-hoc staff scheduling** | Staff shifts are communicated verbally or via informal WhatsApp groups | Scheduling conflicts, no accountability |
| **Limited reach** | Salons rely on walk-ins and word of mouth with no online discoverability | Inability to grow customer base beyond immediate locality |

### 2.4 Impact on Stakeholders

**Business Owners** lose revenue through scheduling gaps, miscalculated commission payouts, and an inability to understand which services or staff members are most profitable. Without analytics, strategic decisions such as hiring a new stylist or introducing a new service are made purely on gut feeling.

**Staff Members** face uncertainty over their expected pay, have no visibility into their personal booking schedules, and are frequently caught in miscommunication between management and customers.

**Customers** experience friction at every touchpoint: difficulty reaching salons by phone during busy hours, uncertainty about pricing, no way to verify staff availability, and no booking confirmation or reminder — all of which erode trust and loyalty.

### 2.5 Why Existing Solutions Fail

International platforms such as Fresha, Vagaro, and StyleSeat exist but are designed for Western markets. They carry pricing structures incompatible with Pakistani small businesses (USD-based subscriptions), lack Urdu or local language support, have no PKR currency integration, and are largely unknown to the local market. There is a clear, underserved demand for a locally anchored, affordable digital solution.

---

## 3. Stakeholder Analysis

### Stakeholder Map

```mermaid
graph TD
    A[SalonCraft Platform] --> B[Salon Owner / Manager]
    A --> C[Staff — Stylists & Barbers]
    A --> D[Customers]
    A --> E[Platform Administrator]
    B -->|Manages| C
    B -->|Serves| D
    E -->|Oversees| A
```

### 3.1 Salon Owner / Manager

| Attribute | Details |
|---|---|
| **Role** | Primary decision-maker; responsible for bookings, staff management, and financial oversight |
| **Current Frustrations** | Manual appointment books, verbal staff scheduling, monthly commission calculations done by hand, no insight into revenue trends, handling customer complaints about double-bookings |
| **What They Gain from SalonCraft** | A centralised dashboard to view all bookings, automated commission calculations, staff shift management, revenue analytics, customer management, and reduced administrative overhead |
| **Decision Power** | High — this stakeholder is the primary customer of the SaaS product and makes the subscription decision |

### 3.2 Staff (Stylists / Barbers)

| Attribute | Details |
|---|---|
| **Role** | Service providers; their time, skills, and availability are the core product of the salon |
| **Current Frustrations** | Uncertainty about their monthly pay, lack of visibility into their own bookings for the day/week, feeling undervalued when commissions are incorrectly calculated, verbal scheduling causing conflicts |
| **What They Gain from SalonCraft** | A personal staff portal showing their daily/weekly schedule, transparent commission tracking in real time, ability to flag availability, and digital payslip generation |
| **Decision Power** | Low to Medium — staff do not purchase the platform but their adoption is critical to its success |

### 3.3 Customers

| Attribute | Details |
|---|---|
| **Role** | End consumers who book and pay for grooming services |
| **Current Frustrations** | Cannot book outside calling hours, do not know which staff member is on duty, receive no reminders, have no digital receipt or service history, and cannot compare prices before visiting |
| **What They Gain from SalonCraft** | 24/7 self-service booking portal, real-time staff availability, automated SMS/email reminders, transparent pricing, and a personal booking history |
| **Decision Power** | Medium — customers drive demand; their satisfaction directly impacts the salon owner's retention of the platform |

### 3.4 Platform Administrator (Super Admin)

| Attribute | Details |
|---|---|
| **Role** | The team managing the SalonCraft SaaS infrastructure; responsible for onboarding new salons, managing subscriptions, monitoring platform health, and providing support |
| **Current Frustrations** | N/A (internal role for the new platform) |
| **What They Gain from SalonCraft** | A super-admin dashboard for tenant management, subscription tracking, usage analytics, and content moderation across all onboarded salons |
| **Decision Power** | High — controls platform-level configurations, feature flags, and access |

---

## 4. User Personas

### Persona 1: Ayesha Khan — Salon Owner

```
╔══════════════════════════════════════════════════════════════╗
║  PERSONA 1 — SALON OWNER                                     ║
║  Name:        Ayesha Khan                                    ║
║  Age:         34                                             ║
║  Business:    Ayesha's Beauty Lounge, Lahore (Gulberg)       ║
║  Staff:       5 (3 stylists, 1 makeup artist, 1 assistant)   ║
║  Tech Level:  Medium-High (uses WhatsApp, Instagram, Canva)  ║
╚══════════════════════════════════════════════════════════════╝
```

**Background:**
Ayesha has run her salon for 6 years. She built her clientele largely through Instagram and word of mouth. She is entrepreneurial, detail-oriented, and genuinely cares about her staff and customers. However, as the salon grew from 2 to 5 staff, the administrative burden has grown exponentially. She now manages bookings through a WhatsApp group, a paper diary, and two pinned Excel spreadsheets — a system that is visibly breaking down.

**Goals:**
- Automate appointment booking so she doesn't personally manage every WhatsApp message
- View a weekly schedule for all 5 staff members at a glance
- Automatically calculate each staff member's commission at month-end based on completed services
- Understand which services generate the most revenue
- Reduce no-show rates by sending automated reminders to clients

**Frustrations:**
- Double bookings occur roughly twice per week, leading to awkward client confrontations
- She spends approximately **2 hours every Sunday** manually computing staff commissions from a paper ledger
- She has no way to know, without calling each staff member, who is available on a given day
- She cannot easily pull up a customer's booking history when they call
- Her Instagram DMs are flooded with appointment requests that she sometimes misses

**Technology Behaviour:**
- Uses WhatsApp Business daily
- Manages salon's Instagram manually
- Has tried Google Calendar but couldn't get staff to adopt it consistently
- Has heard of Fresha but found it confusing and too expensive

> *"I spend two hours every Sunday calculating who gets paid what. It's exhausting. I love my salon but the admin is killing me."*

---

### Persona 2: Bilal Raza — Customer

```
╔══════════════════════════════════════════════════════════════╗
║  PERSONA 2 — CUSTOMER                                        ║
║  Name:        Bilal Raza                                     ║
║  Age:         27                                             ║
║  Occupation:  Software Engineer, Karachi (DHA)               ║
║  Income:      PKR 180,000/month                              ║
║  Tech Level:  High (uses apps for food, rides, payments)     ║
╚══════════════════════════════════════════════════════════════╝
```

**Background:**
Bilal is a young professional who gets a haircut and beard trim every 3 weeks. He has a preferred barber (Usman) at a local barbershop and books everything else in his life — food, transport, groceries — via apps. He finds it jarring and frustrating that booking a haircut still requires a phone call, often goes unanswered, and gives him no guarantee that Usman will be there.

**Goals:**
- Book his appointment online at any time — including late at night after work
- See Usman's availability without having to call
- Receive a reminder the day before so he doesn't forget
- View service prices upfront to decide between a basic cut and a full grooming package
- Have his booking history available so he can track his usual cadence

**Frustrations:**
- Has called salons that don't answer during their own business hours
- Has arrived at the barbershop to find his preferred barber is off that day
- No confirmation is sent after booking verbally — he's unsure if the slot is actually reserved
- No easy way to reschedule without another phone call

**Technology Behaviour:**
- Uses Foodpanda, Uber, Daraz, and EasyPaisa daily
- Books everything digitally wherever possible
- Would immediately adopt a salon booking app if it were available for his preferred barbershop
- Values speed, reliability, and confirmation notifications

> *"I've shown up to salons only to find my barber isn't working that day. I had to go somewhere else and get a terrible haircut. If I could just book online and check who's available, that would solve everything."*

---

## 5. Operational Pain Points

The following eight pain points have been identified through domain research and stakeholder analysis. Each is documented with its root cause and quantified business impact where possible.

### Pain Point 1 — Double Bookings
**Description:** When bookings are taken across multiple channels (phone, WhatsApp, walk-in), there is no single source of truth for staff availability. Two clients may be assigned to the same stylist at the same time.
**Root Cause:** No centralised, real-time booking calendar.
**Impact:** Customer dissatisfaction, lost trust, potential refunds, reputation damage on Google Maps / social media. Occurs an estimated 2–4 times per week in multi-staff salons.

### Pain Point 2 — Missed Appointments
**Description:** Bookings communicated verbally or via WhatsApp are frequently not logged, forgotten, or missed entirely — especially when the salon is busy.
**Root Cause:** No persistent, structured booking record.
**Impact:** An estimated 10–15% of revenue is lost through missed or unrecorded appointments. For a salon turning over PKR 500,000/month, this represents PKR 50,000–75,000 in monthly leakage.

### Pain Point 3 — Manual Commission Calculation
**Description:** At month-end, the salon owner manually totals each staff member's completed services from a paper ledger and applies commission rates (which may differ per staff member or service category).
**Root Cause:** No digital transaction and payroll engine.
**Impact:** 2–4 hours of unproductive owner time per month; frequent calculation errors leading to disputes; staff distrust when they suspect underpayment.

### Pain Point 4 — No Real-Time Staff Availability Visibility
**Description:** Customers cannot check whether their preferred staff member is working on a given day before making the trip to the salon.
**Root Cause:** No public-facing schedule or staff availability interface.
**Impact:** Wasted customer trips, frustration, and likelihood of switching to a competitor. Approximately 1 in 5 salon visits may be impacted by staff unavailability surprises.

### Pain Point 5 — High No-Show Rate
**Description:** With no automated reminder system, customers frequently forget their appointments, particularly those booked days in advance.
**Root Cause:** No notification or reminder infrastructure.
**Impact:** Industry-standard no-show rates without reminders are 15–20%. Each no-show represents a time slot that could have been filled. For a 10-chair salon, 2–3 daily no-shows equate to PKR 30,000–60,000 in monthly lost revenue.

### Pain Point 6 — Ad-Hoc Staff Scheduling
**Description:** Staff shifts are communicated informally (verbally or via WhatsApp) with no documented schedule. Changes are made without formal notice, creating conflicts.
**Root Cause:** No digital scheduling tool adopted by staff and management alike.
**Impact:** Staff conflicts, inconsistent service availability, difficulty planning staffing for busy days (e.g., weekends, Eid).

### Pain Point 7 — Absence of Business Analytics
**Description:** Salon owners have no mechanism to view which services are most profitable, which staff members generate the most revenue, or how performance trends over weeks and months.
**Root Cause:** No data persistence or reporting layer.
**Impact:** Strategic decisions (hiring, service pricing, promotional offers) are made on intuition rather than data, increasing the risk of poor investment.

### Pain Point 8 — No Digital Customer Profile
**Description:** When a returning customer calls, the owner or receptionist has no quick way to look up their previous services, preferences, or booking history.
**Root Cause:** No customer relationship management (CRM) capability.
**Impact:** Inability to personalise service, upsell relevant services, or run targeted loyalty campaigns. Reduces customer lifetime value.

---

## 6. MVP Feature Definition

The following five features constitute the **Minimum Viable Product** of SalonCraft. Each has been selected because it directly addresses a core pain point and cannot be deferred to a later release without compromising the core value proposition of the platform.

---

### Feature 1: Customer & Staff Authentication (JWT + RBAC)

**Description:**
A secure, role-based authentication system supporting three primary roles: `OWNER`, `STAFF`, and `CUSTOMER`. JSON Web Tokens (JWT) are issued upon login and used to protect all API endpoints. Each role has a strictly defined set of permissions. A Super Admin role exists for platform-level management.

**Why It's MVP:**
Every other feature depends on knowing *who* is making a request and *what they are permitted to do*. Without authentication and RBAC, there is no meaningful concept of a "salon", a "booking", or a "commission" belonging to a specific user or business.

**Acceptance Criteria:**
1. A user can register as a Customer and log in with email and password; a JWT is returned and stored client-side.
2. An Owner can log in and access their dashboard; a Staff member logging in with the same credentials is redirected to the Staff portal — not the Owner dashboard.
3. Any API endpoint accessed with an expired or missing JWT returns a `401 Unauthorized` response.

---

### Feature 2: Salon & Service Management

**Description:**
Salon owners can register their salon (name, address, operating hours, contact details) and define a catalogue of services (name, description, duration in minutes, price in PKR). Services can be created, edited, and deactivated. Staff members can be assigned to specific services they are qualified to perform.

**Why It's MVP:**
The service catalogue is the foundational data layer for the booking system. Without defined services (with durations), conflict-free appointment scheduling is impossible. Without a registered salon entity, multi-tenancy cannot function.

**Acceptance Criteria:**
1. An Owner can create a new service with a name, duration (minutes), and price (PKR); it immediately appears in the public-facing booking portal.
2. An Owner can edit an existing service's price and the updated price is reflected in all future bookings but does not alter past records.
3. An Owner can deactivate a service, which hides it from the customer booking portal but preserves it in historical records.

---

### Feature 3: Online Appointment Booking with Conflict Prevention

**Description:**
Customers can browse available services, select a staff member, choose an available time slot, and confirm a booking. The system enforces conflict prevention: a staff member cannot be double-booked. The system checks the staff member's existing appointments and shift schedule before confirming. An automated confirmation email/notification is sent upon booking.

**Why It's MVP:**
This is the primary customer-facing value proposition. It directly replaces the broken phone/WhatsApp booking process and eliminates double bookings — the most damaging operational pain point.

**Acceptance Criteria:**
1. If a customer attempts to book Staff Member A at 14:00 for a 60-minute service, and another booking for Staff Member A already exists between 13:30 and 15:00, the system rejects the booking with a clear conflict message.
2. Upon successful booking, the customer receives a confirmation email/notification with the date, time, staff member name, service, and a cancellation link.
3. A customer can cancel their booking up to 2 hours before the appointment; the slot is then released and becomes available for other customers.

---

### Feature 4: Commission Calculation Engine

**Description:**
Each staff member is assigned a commission rate (percentage) per service category or as a flat overall rate. When an appointment is marked as "completed" by the owner, the system automatically calculates the staff member's earnings for that service. At month-end, a commission report is generated per staff member showing total services rendered, gross service revenue, and net commission earned.

**Why It's MVP:**
Manual commission calculation is one of the two most painful owner frustrations (alongside double bookings). Automating this directly saves 2–4 hours of admin work per month and eliminates financial disputes with staff. It is a key differentiator from generic booking tools.

**Acceptance Criteria:**
1. When an Owner marks an appointment as "Completed", the system automatically logs the revenue and calculates the commission based on the staff member's assigned commission rate.
2. An Owner can view a commission breakdown per staff member for any selected calendar month, showing: services completed, total revenue generated, commission percentage, and total commission earned (in PKR).
3. A Staff member can view their own commission summary (read-only) for the current and previous month via the Staff portal.

---

### Feature 5: Owner Dashboard with Basic Analytics

**Description:**
The Owner Dashboard presents key business metrics in a visual, at-a-glance format: today's bookings timeline, weekly revenue, top-performing services by revenue, staff utilisation rates, and upcoming appointments. Data is presented using simple charts.

**Why It's MVP:**
Without visibility into business performance, the platform is merely a booking tool. The dashboard transforms SalonCraft from a utility into a business intelligence tool — the category of product that justifies a recurring subscription fee for a salon owner. It directly enables data-driven decisions.

**Acceptance Criteria:**
1. The dashboard loads within 3 seconds and displays: today's total bookings count, today's projected revenue, and a timeline of today's appointments by staff member.
2. A "Weekly Revenue" chart displays the total revenue for the past 7 days as a bar chart, broken down by day.
3. A "Top Services" section lists the 5 most booked services by count and by revenue for the current calendar month.

---

## 7. Competitive Analysis

| Feature / Criterion | **SalonCraft** *(Planned)* | **Fresha** | **Vagaro** | **StyleSeat** |
|---|---|---|---|---|
| **Pricing Model** | Freemium (PKR-based) | Free (commission on new clients) | USD $30/month | Commission per booking (25%) |
| **Multi-Tenant (Multiple Salons)** | ✅ Yes | ✅ Yes | ✅ Yes | ❌ No (single salon) |
| **Commission Calculation Engine** | ✅ Built-in, automated | ⚠️ Basic payroll only | ✅ Yes | ❌ No |
| **Online Booking Portal** | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes |
| **Staff Scheduling** | ✅ Yes | ✅ Yes | ✅ Yes | ⚠️ Limited |
| **Pakistan / PKR Support** | ✅ Yes (primary market) | ❌ No | ❌ No | ❌ No |
| **Urdu Language Support** | 🔄 Planned Phase 2 | ❌ No | ❌ No | ❌ No |
| **AI Assistant / Smart Scheduling** | 🔄 Planned Phase 2 | ❌ No | ❌ No | ❌ No |
| **SMS Reminders (Local Carriers)** | ✅ Planned (Twilio) | ✅ Yes (global) | ✅ Yes (global) | ✅ Yes (US only) |
| **Mobile Responsive** | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes |
| **Target Market** | Pakistan / South Asia | Global | USA / Global | USA |
| **Local Payment Integration** | 🔄 Planned (JazzCash/Easypaisa) | ❌ No | ❌ No | ❌ No |
| **Open Source / Self-Hostable** | ❌ No | ❌ No | ❌ No | ❌ No |
| **Free Tier Available** | ✅ Yes | ✅ Yes | ❌ No | ❌ No |

**Key Differentiator:** SalonCraft is the only solution in this comparison designed *from the ground up* for the Pakistani market — with PKR pricing, local payment gateway integration planned, and a commission engine calibrated for the informal pay structures common in local salons. International competitors treat Pakistan as an afterthought; SalonCraft treats it as the primary audience.

---

## 8. Success Metrics

The following six metrics will be used to evaluate the success of the SalonCraft MVP at the end of the initial release phase (targeting a 90-day post-launch window for the FYP demonstration):

| # | Metric | Target | Measurement Method |
|---|---|---|---|
| **1** | **Double Booking Rate** | Reduce to 0 for digitised salons | Count of booking conflicts flagged vs. actual double-bookings created post-system adoption |
| **2** | **Commission Calculation Time** | Reduce from ~2 hours/month to < 5 minutes | Owner self-reported time-on-task; dashboard report generation time logged |
| **3** | **Booking Completion Rate** | ≥ 85% of initiated bookings confirmed | (Confirmed bookings / initiated bookings) × 100 tracked in platform analytics |
| **4** | **No-Show Rate** | Reduce from ~18% to < 8% with automated reminders | (No-shows / total bookings) × 100 per month |
| **5** | **Owner Dashboard Engagement** | ≥ 70% of owners log in to the dashboard ≥ 3× per week | Session analytics per user role |
| **6** | **System Uptime** | ≥ 99.5% uptime during operating hours | Monitored via UptimeRobot or equivalent during FYP evaluation period |

---

## 9. Scope Definition

### ✅ In Scope — Initial MVP Release

- User authentication and registration (Customer, Staff, Owner, Super Admin roles)
- JWT-based session management and RBAC across all API endpoints
- Salon profile creation and management (single salon per Owner account)
- Service catalogue management (create, edit, deactivate services)
- Staff profile management (add staff, assign services, set commission rates)
- Staff shift/availability scheduling (weekly recurring schedule)
- Customer-facing booking portal (browse services → select staff → select time → confirm)
- Real-time conflict prevention in appointment scheduling
- Appointment lifecycle management (Pending → Confirmed → Completed / Cancelled)
- Automated email confirmation and reminder notifications (via SendGrid or similar)
- Commission calculation engine (percentage-based per completed appointment)
- Monthly commission report per staff member
- Owner Dashboard: today's bookings, weekly revenue chart, top services, staff utilisation
- Basic Customer profile: booking history, upcoming appointments
- Responsive web design (mobile and desktop)
- PostgreSQL database with full relational data model
- RESTful API with documented endpoints (Swagger/OpenAPI)

### ❌ Out of Scope — Deferred to Future Phases

| Feature | Rationale for Deferral |
|---|---|
| **Mobile Native App (iOS / Android)** | Responsive web covers mobile use cases for MVP; native app requires separate build pipeline |
| **In-App Payment Processing (JazzCash / Easypaisa)** | Payment gateway integration adds significant compliance complexity; deferred to Phase 2 |
| **AI Scheduling Assistant** | Requires sufficient historical data to train/tune; not available at launch |
| **Multi-Salon Support (Franchise / Chain)** | Architecture supports multi-tenancy but UI for managing multiple branches deferred |
| **Inventory Management** | Out of core value proposition for MVP; planned for Phase 3 |
| **Customer Loyalty / Points System** | High complexity, low MVP priority; deferred to Phase 2 |
| **Urdu Language Localisation** | i18n framework will be built into architecture but Urdu translation deferred |
| **Advanced Analytics & Forecasting** | Phase 2 feature; MVP covers basic reporting only |
| **Third-Party Integrations (Instagram DM Booking, WhatsApp Business API)** | Complex external dependencies; deferred post-MVP |
| **SMS Notifications via Local Carriers** | Email notifications in MVP; SMS added in Phase 2 |

---

## Appendix A — System Architecture Overview (High-Level)

```mermaid
graph TD
    subgraph Client Layer
        A[Customer Browser]
        B[Owner Browser]
        C[Staff Browser]
    end

    subgraph API Layer
        D[Express.js REST API]
        E[JWT Auth Middleware]
        F[RBAC Guard]
    end

    subgraph Service Layer
        G[Booking Service]
        H[Commission Engine]
        I[Notification Service]
        J[Analytics Service]
    end

    subgraph Data Layer
        K[(PostgreSQL Database)]
    end

    A -->|HTTPS| D
    B -->|HTTPS| D
    C -->|HTTPS| D
    D --> E --> F
    F --> G
    F --> H
    F --> I
    F --> J
    G --> K
    H --> K
    J --> K
    I -->|Email via SendGrid| A
    I -->|Email via SendGrid| B
```

---

## Appendix B — Booking Lifecycle State Diagram

```mermaid
stateDiagram-v2
    [*] --> Pending : Customer submits booking
    Pending --> Confirmed : Owner confirms / Auto-confirmed
    Pending --> Cancelled : Customer cancels before confirmation
    Confirmed --> Completed : Service delivered; Owner marks complete
    Confirmed --> Cancelled : Customer cancels (> 2 hrs before)
    Confirmed --> NoShow : Customer does not arrive
    Completed --> [*]
    Cancelled --> [*]
    NoShow --> [*]
```

---

*Document prepared for FYP Week 1 supervisor review. All personas, metrics, and scope items are subject to revision following supervisor feedback.*
