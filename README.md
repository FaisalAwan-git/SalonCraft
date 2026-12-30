# SalonCraft 💈

> All-in-One Booking, Staff Scheduling & Commission App for Salons & Barbershops


[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.x-61DAFB)](https://reactjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20.x-green)](https://nodejs.org/)

## 🚀 Overview

SalonCraft is a full-stack web application that transforms traditional salon and barbershop operations into a centralized, intelligent, automated digital management platform.

### Key Features

- 📅 **Online Appointment Booking** – Customers book 24/7 with real-time availability
- 👥 **Staff Management** – Schedules, services, and performance tracking
- 💰 **Commission Engine** – Automatic, configurable commission calculations
- 📊 **Business Analytics** – Revenue, appointments, and staff performance insights
- 🤖 **AI Assistant** – Powered by Google Gemini for customer support
- 🔔 **Notifications** – Booking confirmations and reminders
- 🏪 **Multi-Tenant** – Support for multiple independent salons

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui |
| Backend | Node.js, Express.js, TypeScript |
| Database | PostgreSQL, Prisma ORM |
| Auth | JWT (access + refresh tokens), bcrypt |
| AI | Google Gemini API |
| Storage | Cloudinary |
| Deployment | Vercel (frontend), Render (backend), Neon (DB) |

## 📁 Project Structure

```
SalonCraft/
├── frontend/    # React + Vite application
├── backend/     # Express.js API server
├── docs/        # Technical documentation
└── .github/     # CI/CD workflows
```

## 🏃 Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 15+
- pnpm (recommended)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/saloncraft.git
cd saloncraft

# Install backend dependencies
cd backend && pnpm install

# Install frontend dependencies
cd ../frontend && pnpm install

# Set up environment variables
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local

# Run database migrations
cd backend && pnpm prisma migrate dev

# Seed the database
pnpm prisma db seed

# Start development servers
pnpm dev  # in both frontend/ and backend/
```

## 📚 Documentation

- [Week 1 – Personas & Problem Statement](./docs/week1-personas-problem/)
- [Week 2 – Software Requirements Specification](./docs/week2-srs/)
- [Week 3 – Architecture & Diagrams](./docs/week3-architecture/)
- [Week 4 – Database & Wireframes](./docs/week4-database-wireframes/)
- [API Documentation](./docs/api/)

## 👥 Team

**University FYP Project** – Computer Science Department

## Gemini AI assistant setup

The Gemini API key is read by the backend only. Set `GEMINI_API_KEY` in `backend/.env` (never in the frontend). Create a key in [Google AI Studio](https://aistudio.google.com/app/apikey), restart the backend, and chat with the SalonCraft assistant. The backend uses the `gemini-2.5-flash` model; without a key, the assistant returns a fallback message.

