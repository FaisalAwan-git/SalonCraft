# SalonCraft – Installation Guide

## Prerequisites

Before starting, install the following tools:

### 1. Install Node.js (v20 LTS)
Download from: https://nodejs.org/en/download
- Choose **Windows Installer (.msi)** – LTS version (20.x)
- Run the installer with default settings
- Verify: open a new terminal and run `node --version` and `npm --version`

### 2. Install pnpm (Recommended Package Manager)
After Node.js is installed, run:
```powershell
npm install -g pnpm
```

### 3. Install PostgreSQL
Download from: https://www.postgresql.org/download/windows/
- Run the installer
- Remember the password you set for the `postgres` user
- Default port: **5432**

---

## Project Setup

### Step 1: Configure Environment Variables

**Backend:**
```powershell
Copy-Item "backend\.env.example" "backend\.env"
```
Edit `backend\.env` and fill in:
- `DATABASE_URL` — your PostgreSQL connection string
- `JWT_ACCESS_SECRET` — any long random string (64+ chars)
- `JWT_REFRESH_SECRET` — another long random string (64+ chars)

**Frontend:**
```powershell
Copy-Item "frontend\.env.example" "frontend\.env.local"
```

### Step 2: Install Backend Dependencies
```powershell
Set-Location backend
pnpm install
```

### Step 3: Set Up Database
```powershell
# Generate Prisma client
pnpm prisma generate

# Run migrations (creates all tables)
pnpm prisma migrate dev --name init

# Seed sample data
pnpm prisma db seed
```

### Step 4: Install Frontend Dependencies
```powershell
Set-Location ..\frontend
pnpm install
```

### Step 5: Run Development Servers

**Terminal 1 — Backend (port 5000):**
```powershell
Set-Location backend
pnpm dev
```

**Terminal 2 — Frontend (port 5173):**
```powershell
Set-Location frontend
pnpm dev
```

### Step 6: Open in Browser
Navigate to: http://localhost:5173

---

## Demo Credentials (after seeding)

| Role         | Email                           | Password      |
|--------------|---------------------------------|---------------|
| Super Admin  | admin@saloncraft.com            | Admin@123!    |
| Salon Owner  | ayesha@saloncraft.com           | Owner@123!    |
| Staff        | zara.stylist@saloncraft.com     | Staff@123!    |
| Customer     | bilal@example.com               | Customer@123! |

---

## API Health Check

After starting the backend:
```
GET http://localhost:5000/health
```
Expected response:
```json
{
  "success": true,
  "message": "SalonCraft API is running",
  "version": "v1",
  "environment": "development"
}
```

---

## Project Structure Quick Reference

```
SalonCraft/
├── frontend/        → React + Vite (port 5173)
├── backend/         → Express API (port 5000)
│   └── prisma/      → Database schema & migrations
└── docs/            → Technical documentation
```
