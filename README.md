# 🌍 TripNest — Travel Planning & Trip Management Platform

<div align="center">

![TripNest Banner](https://img.shields.io/badge/TripNest-AI%20Powered%20Travel%20Platform-10b981?style=for-the-badge&logo=google-maps&logoColor=white)

**Plan smarter. Travel better. Collaborate effortlessly.**

[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-trip--nest--sand.vercel.app-10b981?style=for-the-badge)](https://trip-nest-sand.vercel.app)
[![Backend API](https://img.shields.io/badge/⚙️_Backend_API-Render-46E3B7?style=for-the-badge)](https://tripnest-backend-4epj.onrender.com)

---

[![Java](https://img.shields.io/badge/Java_21-ED8B00?style=flat&logo=openjdk&logoColor=white)](https://openjdk.org/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot_3.2-6DB33F?style=flat&logo=spring&logoColor=white)](https://spring.io/projects/spring-boot)
[![React](https://img.shields.io/badge/React_18-20232A?style=flat&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL_16-4169E1?style=flat&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat&logo=docker&logoColor=white)](https://www.docker.com/)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat&logo=vercel&logoColor=white)](https://vercel.com/)
[![Render](https://img.shields.io/badge/Render-46E3B7?style=flat&logo=render&logoColor=white)](https://render.com/)
[![Ollama](https://img.shields.io/badge/Ollama-Local_AI-111111?style=flat)](https://ollama.com/)

</div>

---

## 🔗 Links

| Service | Link |
|---|---|
| 🌐 **Live Application** | [https://trip-nest-sand.vercel.app](https://trip-nest-sand.vercel.app) |
| ⚙️ **REST API** | [https://tripnest-backend-4epj.onrender.com](https://tripnest-backend-4epj.onrender.com) |
| 📦 **GitHub** | [github.com/vadagammanikanta/TripNest](https://github.com/vadagammanikanta/TripNest) |

> ⚠️ The backend is hosted on Render's free tier and may take ~30 seconds to wake up on the first request.

---

## 📋 Table of Contents

1. [About](#about)
2. [Features](#features)
3. [Tech Stack](#tech-stack)
4. [Architecture](#architecture)
5. [Project Structure](#project-structure)
6. [Getting Started](#getting-started)
7. [Environment Variables](#environment-variables)
8. [API Documentation](#api-documentation)
9. [Developer](#developer)

---

<a id="about"></a>

## 🎯 About

**TripNest** is a full-stack travel planning and trip management web application built with **React.js** and **Spring Boot**. It enables travelers to plan trips, manage budgets, collaborate with friends, and get AI-powered travel guidance — all in one place.

### What TripNest does:
- 🗺️ Plan trips with day-wise itineraries and activity scheduling
- 💰 Track budgets and expenses across categories
- 👥 Collaborate with friends and family on shared trip plans
- 📁 Organize travel documents (tickets, visas, hotel bookings)
- 🔔 Stay notified with trip reminders and budget alerts
- 🌍 Discover destinations with curated guides and maps
- 🤖 Get AI-powered travel guidance via an integrated Tourist Guide chatbot
- 🌦️ View live weather forecasts for any destination

---

<a id="features"></a>

## 🧩 Features

### 🔐 Authentication & User Management
- JWT-based stateless authentication
- Google OAuth2 Sign-In (Google Identity Services)
- Password reset via email token
- Profile management with avatar upload
- Role-based access: **Traveler**, **Group Admin**, **Administrator**

### 🗺️ Trip Management
- Create, edit, delete, and share trips
- Trip sharing via unique public token (shareable link)
- Full trip timeline and status tracking
- Day-wise itinerary creation with activity types:
  - Sightseeing, Transportation, Accommodation, Dining, Adventure, Shopping

### 💰 Budget & Expense Tracking
- Per-trip budget planning
- Expense recording with category tagging
- Category-wise breakdown: Transportation, Hotel, Food, Shopping, Entertainment, Miscellaneous
- Real-time budget gauge and overspend alerts
- Expense reports with pie charts and bar graphs
- **Group Expense Splitting** — auto-split bills among trip members with settlement views

### 👥 Group Collaboration
- Invite members by email or username
- Role management (Owner, Editor, Viewer)
- **Real-time Group Chat** per trip
- Shared itineraries and expenses

### 🌍 Destination Discovery
- Browse and search destinations
- Destination details and attraction listings
- **Interactive Map** with location markers (Leaflet.js + OpenStreetMap)
- **Live Weather Widget** powered by Open-Meteo API (no key required)

### 📁 Document Management
- Upload travel documents (PDF, images)
- Store tickets, hotel bookings, and visas per trip
- Trip PDF export (complete itinerary summary)

### 🔔 Notifications
- Trip and activity reminders
- Budget overspend alerts
- Group invitation notifications
- In-app notification bell with mark-as-read

### 📊 Analytics & Dashboards
- **Traveler Dashboard:** Upcoming trips, budget gauge, expense summary, travel statistics
- **Admin Dashboard:** User analytics, trip analytics, platform activity logs

### 🤖 AI Tourist Guide
- Powered by the local **Ollama** model `qwen2.5:3b` through the Spring Boot backend
- Context-aware: knows your active trip details, budget, and expenses
- Provides tourist recommendations, food guides, and packing tips
- Saves authenticated conversation history in PostgreSQL
- Uses destination catalogue and OpenStreetMap data as a clearly labeled non-AI fallback
- Live weather awareness for travel advice
- Floating chat widget accessible on every screen

---

<a id="tech-stack"></a>

## 🏛️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, React Router v7, Vite, Vitest, Axios |
| **Styling** | Vanilla CSS, Custom Design System, Dark/Light Mode |
| **Maps** | Leaflet.js + React-Leaflet + OpenStreetMap |
| **Charts** | Chart.js + React-ChartJS-2 (Pie, Bar, Doughnut) |
| **Icons** | Lucide React |
| **Backend** | Spring Boot 3.2.5, Spring Security, Spring Data JPA |
| **Authentication** | JWT (JJWT 0.11.5), Google OAuth 2.0 |
| **Validation** | Spring Boot Validation (Jakarta) |
| **PDF Generation** | OpenPDF 1.3.30 |
| **API Docs** | SpringDoc OpenAPI (Swagger UI) |
| **Database (target configuration)** | PostgreSQL 16 |
| **Existing hosted database** | MySQL-compatible TiDB; unchanged until the approved data migration |
| **AI** | Local Ollama (`qwen2.5:3b` by default; backend-only requests) |
| **Weather API** | Open-Meteo + Open-Meteo Geocoding API |
| **Containerization** | Docker, Docker Compose |
| **Frontend Hosting** | Vercel |
| **Backend Hosting** | Render |

---

<a id="architecture"></a>

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    User's Browser                           │
│        React SPA (Vercel CDN — trip-nest-sand.vercel.app)   │
└──────────────────────┬──────────────────────────────────────┘
                       │  /api/* proxied via vercel.json
                       ▼
┌─────────────────────────────────────────────────────────────┐
│         Spring Boot REST API (Render Free Tier)             │
│          tripnest-backend-4epj.onrender.com                 │
│  ├── Spring Security + JWT                                  │
│  ├── Google OAuth2 endpoint                                 │
│  ├── Spring Data JPA + Hibernate                            │
│  └── OpenPDF + Swagger UI                                   │
└──────────────────────┬──────────────────────────────────────┘
                       │ PostgreSQL JDBC (target; schema/data migration pending)
                       ▼
┌─────────────────────────────────────────────────────────────┐
│          PostgreSQL 16 (new target database)                 │
│       Existing hosted TiDB remains unchanged until cutover   │
└─────────────────────────────────────────────────────────────┘

External APIs:
  ├── Spring Boot backend → locally hosted Ollama (`OLLAMA_BASE_URL`)
  └── Browser             → Open-Meteo weather and geocoding APIs
```

---

<a id="project-structure"></a>

## 📁 Project Structure

```
TripNest/
├── tripnest/                              # Spring Boot Backend
│   ├── src/main/java/com/tripnest/
│   │   ├── controller/                   # REST API Controllers
│   │   ├── service/                      # Business Logic Layer
│   │   ├── repository/                   # Spring Data JPA Repositories
│   │   ├── entity/                       # JPA Entity Classes
│   │   ├── dto/                          # Request / Response DTOs
│   │   ├── security/                     # JWT + Spring Security Config
│   │   └── DataInitializer.java          # Seed data on startup
│   ├── src/main/resources/
│   │   └── application.properties        # App configuration
│   └── Dockerfile
│
├── tripnest-frontend/                     # React Frontend
│   ├── src/
│   │   ├── components/                   # Page & Feature Components
│   │   │   ├── Dashboard.js              # Main traveler dashboard
│   │   │   ├── TripList.js / TripForm.js / TripDetail.js
│   │   │   ├── ItineraryDay.js           # Day-wise itinerary
│   │   │   ├── ExpenseForm.js / ExpenseList.js / ExpenseSplits.js
│   │   │   ├── GroupChat.js              # Real-time group chat
│   │   │   ├── AiAssistant.js            # AI Tourist Guide widget
│   │   │   ├── WeatherWidget.js          # Live weather forecast
│   │   │   ├── TripMap.js                # Interactive Leaflet map
│   │   │   ├── DocumentManager.js        # File upload & management
│   │   │   ├── AnalyticsDashboard.js     # Charts & reports
│   │   │   ├── AdminDashboard.js         # Admin panel
│   │   │   ├── Profile.js                # User profile & settings
│   │   │   ├── Navbar.js / NotificationBell.js
│   │   │   ├── Login.js / Register.js / ForgotPassword.js / ResetPassword.js
│   │   │   └── PublicTripView.js         # Shareable trip page
│   │   ├── context/
│   │   │   ├── AuthContext.js            # Auth state (JWT + user)
│   │   │   └── ThemeContext.js           # Dark / Light mode
│   │   ├── services/                     # Axios API service modules
│ │ │ ├── aiGuide.service.js # Conversation API + weather context
│   │   │   ├── trip.service.js
│   │   │   ├── expense.service.js
│   │   │   ├── auth.service.js
│   │   │   └── ...
│   │   ├── App.js                        # Routes
│   │   └── App.css                       # Global design system
│   ├── vercel.json                       # Vercel proxy → Render backend
│   ├── nginx.conf                        # Nginx SPA config (Docker)
│   └── Dockerfile
│
├── docker-compose.yml                    # Local Docker stack
├── docker-compose.prod.yml               # Production Docker stack
├── TripNest.postman_collection.json      # Postman API collection
└── README.md
```

---

<a id="getting-started"></a>

## 🚀 Getting Started

### Prerequisites

- **Java 21**
- **Node.js 18+**
- **Docker & Docker Compose** (for containerized setup)
- **PostgreSQL 16** (for local dev without Docker)

---

### Option 1 — Run with Docker (Recommended)

```bash
# 1. Clone the repository
git clone https://github.com/vadagammanikanta/TripNest.git
cd TripNest

# 2. Create a local environment file and replace every placeholder.
#    Do not commit .env; .env.example is safe to copy.
cp .env.example .env

# 3. Build the frontend assets required by its Docker image
cd tripnest-frontend
npm ci
npm run build
cd ..

# 4. Start the new PostgreSQL service only.
#    The backend requires the separately reviewed/migrated schema before startup.
docker compose up -d db

# PostgreSQL: localhost:5433
# Do not start the backend/frontend until the approved schema/data migration
# is complete.
```

**Windows PowerShell:** run these commands from the repository root instead of
the `cp`/`cd` commands above:
```powershell
Copy-Item .env.example .env
notepad .env
Set-Location .\tripnest-frontend
npm.cmd ci
npm.cmd run build
Set-Location ..
docker compose up -d db
```
Replace the placeholder values in `.env` before starting Compose. The sample
does not contain production credentials.

---

### Option 2 — Run Locally (Dev Mode)

**Backend:**
```bash
cd tripnest
# Set DB_URL, DB_USERNAME, DB_PASSWORD, and TRIPNEST_JWT_SECRET first.
# Flyway applies pending schema migrations before Hibernate validates the schema.
./mvnw spring-boot:run
# API runs at http://localhost:8080
```

**Frontend:**
```bash
cd tripnest-frontend
npm ci
npm run dev
# App runs at http://localhost:5173
```
The frontend requires Node.js 22.12 or newer. Vite proxies `/api` requests to
the local Spring Boot server at `http://localhost:8080`.

### Apply the initial PostgreSQL schema locally

Flyway applies `V1__initial_schema.sql` automatically when the backend starts.
Run this only against an already-created, empty local `tripnest_db` database.
Do not point this command at the original MySQL source or an existing PostgreSQL
database: V1 is an initial schema migration and intentionally fails rather than
baselining or overwriting pre-existing tables. It creates schema only; it does
not import MySQL records. Existing role and destination initializers run after
Flyway and Hibernate validation.

Windows PowerShell, from the repository root:
```powershell
$env:DB_URL = "jdbc:postgresql://localhost:5433/tripnest_db"
$env:DB_USERNAME = "tripnest_app"
$securePassword = Read-Host "Local PostgreSQL application password" -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
    $env:DB_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
}
finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
}
$bytes = New-Object byte[] 32
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$env:TRIPNEST_JWT_SECRET = [Convert]::ToBase64String($bytes)
$rng.Dispose()
Set-Location .\tripnest
.\mvnw.cmd spring-boot:run
```

Set `DB_URL` explicitly when another application has configured a global
`DB_URL`; use the TripNest PostgreSQL database, not another application's
database. In a second terminal, start the frontend:
```powershell
Set-Location .\tripnest-frontend
npm.cmd ci
npm.cmd run dev
```

---

<a id="environment-variables"></a>

## ⚙️ Environment Variables

For Docker Compose, copy the root `.env.example` to `.env` and replace the
database username, database password, PostgreSQL admin password and JWT-secret
placeholders with locally configured values. Use an application username
different from `postgres`; the app connects with `DB_USERNAME` and `DB_PASSWORD`,
not the bootstrap admin password. Compose creates a separate `tripnest_postgres_data`
volume; it does not attach or remove the former MySQL `db_data` volume.
No MySQL data or uploaded documents are imported by this configuration change.
For local backend development, set `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` and
`TRIPNEST_JWT_SECRET` in the shell before starting Spring Boot. Configure `GOOGLE_CLIENT_ID` in the backend environment and
`VITE_GOOGLE_CLIENT_ID` in
`tripnest-frontend/.env.local` with the same Google OAuth web client ID.

Password-reset email requires the following SMTP settings in the backend
environment: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`,
`SMTP_FROM`, and optionally `TRIPNEST_FRONTEND_URL`. Without these settings,
the password-reset endpoint returns a configuration error and does not issue
or expose reset tokens.

Run Ollama locally or on a trusted private network. The backend sends model
requests to `OLLAMA_BASE_URL` (default `http://localhost:11434`) using
`OLLAMA_MODEL` (default `qwen2.5:3b`). No provider API key or paid AI API is used.
The browser sends AI/chat requests only to authenticated TripNest endpoints and
never contacts Ollama directly. The existing free Open-Meteo weather lookup
remains browser-side. Connection and response timeouts are configurable.
The Docker Compose example uses `http://host.docker.internal:11434` because
`localhost` inside the backend container is the container itself. Override that
URL with an address reachable from the backend when using a non-Docker host.

Create `tripnest-frontend/.env.local` for optional Google sign-in:

```env
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id
```

| Variable | Description | Where to get |
|---|---|---|
| `DB_URL` | PostgreSQL JDBC URL for the local backend (`localhost:5433` with Compose) | Local PostgreSQL configuration |
| `DB_USERNAME` | PostgreSQL application database user | Configure locally; use a least-privilege role in production |
| `DB_PASSWORD` | PostgreSQL application database password | Configure locally; never commit |
| `POSTGRES_ADMIN_PASSWORD` | PostgreSQL container bootstrap superuser password; not used by Spring Boot | Configure locally; never commit |
| `VITE_GOOGLE_CLIENT_ID` | Public Google OAuth2 Client ID | [Google Cloud Console](https://console.cloud.google.com/) |
| `OLLAMA_BASE_URL` | Backend URL for the local/private Ollama service (defaults to `http://localhost:11434`) | Local Ollama configuration |
| `OLLAMA_MODEL` | Ollama model used by the backend (defaults to `qwen2.5:3b`) | Installed local Ollama model |
| `OLLAMA_CONNECT_TIMEOUT` | Ollama connection timeout (defaults to `5s`) | Optional |
| `OLLAMA_READ_TIMEOUT` | Ollama response timeout (defaults to `120s`) | Optional |

> The weather API (Open-Meteo) requires **no API key**.
>
> Vite exposes `VITE_*` variables to the browser bundle. Use this prefix only for
> public configuration such as the Google OAuth client ID; never put API secrets there.

---

<a id="api-documentation"></a>

## 📖 API Documentation

Swagger UI is available when the backend is running:

- **Local:** `http://localhost:8080/swagger-ui.html`
- **Production:** `https://tripnest-backend-4epj.onrender.com/swagger-ui.html`

A full **Postman collection** is included at the root:
```
TripNest.postman_collection.json
```

### Key API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/signin` | Login with email & password |
| `POST` | `/api/auth/signup` | Register new user |
| `POST` | `/api/auth/oauth2/google` | Google Identity credential login |
| `POST` | `/api/ai/guide` | Authenticated local AI travel guide (requires configured Ollama service/model) |
| `GET` | `/api/trips` | Get all trips for current user |
| `POST` | `/api/trips` | Create a new trip |
| `GET` | `/api/trips/{id}` | Get trip details |
| `GET` | `/api/trips/{id}/itineraries` | Get day-wise itinerary |
| `POST` | `/api/trips/{tripId}/itineraries/{itineraryId}/generate` | Generate and save activities for an empty itinerary day using Ollama |
| `GET` | `/api/trips/{id}/expenses` | Get trip expenses |
| `POST` | `/api/trips/{id}/members` | Invite member to trip |
| `GET` | `/api/destinations` | Browse destinations |
| `GET` | `/api/notifications` | Get user notifications |

---

<a id="developer"></a>

## 👨‍💻 Developer

**V S S S Manikanta**

[![GitHub](https://img.shields.io/badge/GitHub-vadagammanikanta-181717?style=flat&logo=github)](https://github.com/vadagammanikanta)

- 🔗 **GitHub:** [github.com/vadagammanikanta](https://github.com/vadagammanikanta)
- 🚀 **Live App:** [trip-nest-sand.vercel.app](https://trip-nest-sand.vercel.app)
- 📦 **Repo:** [github.com/vadagammanikanta/TripNest](https://github.com/vadagammanikanta/TripNest)

---

<div align="center">
  <strong>Built with ❤️ by V S S S Manikanta</strong><br/><br/>
  <a href="https://trip-nest-sand.vercel.app">🚀 Try TripNest Live →</a>
</div>
