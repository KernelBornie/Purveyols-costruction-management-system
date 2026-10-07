<div align="center">

# PURVEYOLS Construction Management System

**Enterprise-grade ERP for building & civil contractors**

Real-time project control, tender management, field operations, and financial oversight — unified in a single full-stack platform.

[![TypeScript](https://img.shields.io/badge/TypeScript-99.1%25-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Node](https://img.shields.io/badge/Node-22-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Deployed on Render](https://img.shields.io/badge/deployed-Render-46E3B7?logo=render&logoColor=white)](https://purveyols-erp.onrender.com)

🌐 **Live Application:** [https://purveyols-erp.onrender.com](https://purveyols-erp.onrender.com)  
📋 **Report Issue:** [GitHub Issues](https://github.com/KernelBornie/Purveyols-costruction-management-system/issues)  
📖 **Change Policy:** [docs/CHANGE_POLICY.md](docs/CHANGE_POLICY.md)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Feature Modules](#feature-modules)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Integration Status](#integration-status)
- [Project Structure](#project-structure)
- [Roles & Permissions](#roles--permissions)
- [Development Workflow](#development-workflow)
- [Deployment](#deployment)
- [Security](#security)
- [Roadmap](#roadmap)
- [License](#license)

---

## Overview

PURVEYOLS CMS is a unified enterprise resource planning platform purpose-built for construction contracting firms operating in Zambia and the wider SADC region. It consolidates eleven core operational domains — from tender acquisition through project delivery and financial settlement — into a single authenticated workspace.

**Design principles:**

- **Offline-first.** The platform operates on a local JSON store with optional MongoDB dual-sink mirroring. The system boots and functions without any external service.
- **Graceful dormancy.** Every third-party integration (SMS, email, mobile money, media vault) declares an explicit `LIVE` / `DORMANT` / `MISCONFIGURED` state at boot. Missing credentials disable a feature cleanly — they never crash the system.
- **Role-aware execution.** Every action is gated by RBAC. Directors approve. Foremen log. Accountants verify. The permission matrix is enforced at both the API and the UI layer.
- **Audit-complete.** Every mutation flows through a central audit trail. Tender approvals, project transitions, bid submissions, and payment executions are all reconstructible from the log.

---

## Feature Modules

### Core & Strategy

| Module | Purpose |
|---|---|
| **Dashboard** | Unified KPI surface — treasury balance, project pipeline, fleet status, live approval feed |
| **AI Assistant** | Gemini-powered ERP copilot with a universal CAD/vector engine for site plans, foundation layouts, and workflow diagrams |
| **Live Monitoring** | Real-time WebSocket gateway for weather telemetry, fleet tracking, and geofence enforcement |
| **Analytics & Insights** | Cross-domain reporting with heatmaps, Gantt timelines, and completion-versus-budget analysis |

### Project & Tender Management

| Module | Purpose |
|---|---|
| **Projects** | Project charters with GPS-tagged locations, task dependencies, assigned personnel, and document vaults |
| **Tenders & RFQs** | Commercial tender registry with approval workflow, audit trail, and PDF dossier export |
| **BOQs** | Itemised bill-of-quantities sheets with material and labour rates |
| **Advertised Projects** | Automated tender sourcing from public portals (ZPPA, AfDB, World Bank, IZB, Absa, FNB, Zanaco) |

### Operations & Labour

| Module | Purpose |
|---|---|
| **Workers** | Field labour register with trade specialisations and compliance expiry tracking |
| **Visitors** | Site visitor logbook with contact tracing |
| **Subcontracts** | Subcontractor agreements with payment standings |
| **Spare Parts** | Equipment maintenance and stock-level matrix |
| **Procurement** | Material requisition workflow with priority queues |
| **Delivery Notes** | Material waybills with signature capture |

### Site & Drawings

| Module | Purpose |
|---|---|
| **Site Plans** | GPS-anchored site diaries, safety audits, weather logs |
| **Drawings** | Revision-controlled drawing register (architectural, structural, electrical, plumbing) |
| **CAD Calculator** | On-site quantity and material calculators |
| **Surveys** | Field survey capture with geospatial integration |
| **Safety Reports** | Hazard inspections with severity classification and resolution tracking |

### Finance & Administration

| Module | Purpose |
|---|---|
| **Funding Requests** | Cash requisition approvals with Director sign-off |
| **Report Generator** | Automated PDF/CSV report compilation |
| **Compliance Audit Trail** | Immutable log of every system mutation |
| **Secure Mail** | Encrypted internal messaging |
| **Profile & Settings** | Per-user theme, font size, mobile money accounts |

---

## Architecture
┌─────────────────────────────────────────────────────────────┐
│ Browser (React 19 SPA) │
│ ┌──────────────┐ ┌──────────────┐ ┌──────────────────┐ │
│ │ MUI modules │ │ Tailwind UI │ │ CAD/vector engine│ │
│ └──────────────┘ └──────────────┘ └──────────────────┘ │
│ │ │ │ │
│ └────────────────┴────────────────────┘ │
│ │ Axios (fetch adapter) │
└──────────────────────────┼───────────────────────────────────┘
│
┌──────────────────────────▼───────────────────────────────────┐
│ Express API Gateway (server.ts) │
│ ┌───────────────────────────────────────────────────────┐ │
│ │ /api/state /api/tenders /api/projects │ │
│ │ /api/bids /api/advertised-projects │ │
│ │ /api/payments /api/safety-reports │ │
│ │ /api/ai/* /api/weather/* /api/audit │ │
│ │ /api/integrations/selftest (diagnostic) │ │
│ └───────────────────────────────────────────────────────┘ │
│ │ │ │ │
│ ┌──────▼──────┐ ┌────▼──────┐ ┌──────▼────────────┐ │
│ │ db.json │ │ MongoDB │ │ Document vault │ │
│ │ (primary) │ │ (optional │ │ /uploads/ │ │
│ │ │ │ mirror) │ │ │ │
│ └─────────────┘ └───────────┘ └───────────────────┘ │
│ │
│ Service layer: smsService · mailService · cloudinaryService │
│ airtelMoney · newsService · aiService │
└──────────────────────────────────────────────────────────────┘

text

**Runtime characteristics:**

- Single-process Node server (`server.ts`) hosting both the API and the Vite-built SPA
- File-backed persistence (`db.json`) with optional MongoDB Atlas mirroring for durability across deploys
- WebSocket channel for real-time geofence breaches, weather telemetry, and fleet position updates
- JSPDF client-side PDF generation for tender dossiers, BOQs, and dashboard exports

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 20.x (22.x recommended)
- **npm** ≥ 10.x
- A modern browser (Chrome, Edge, Firefox, Safari — last two major versions)

### Access the Live Application

The production deployment is available at:

**https://purveyols-erp.onrender.com**

Log in with your organisation credentials. If this is your first visit, the platform seeds default Director and Admin accounts on initial boot — change the passwords immediately from **Profile → Settings**.

### Run a Local Development Instance

```bash
# Clone the repository
git clone https://github.com/KernelBornie/Purveyols-costruction-management-system.git
cd Purveyols-costruction-management-system

# Install dependencies
npm install

# Copy the environment template
cp .env.example .env.local

# Edit .env.local and populate the credentials you have available.
# Every integration is optional — the platform boots with an empty env.

# Start the development server
npm run dev
The local dev server binds to port 3000. The same build is deployed to the production URL above.

Build for Production
bash
npm run build
npm run start
The production build compiles the SPA to dist/ and bundles server.ts to a single ES module served by Node.

Environment Configuration
Every environment variable is optional. The platform reports its integration state on boot:

text
[Config] Integration status
────────────────────────────────────────────────────────────────────────
  Google Gemini AI        LIVE
  OpenAI (AI fallback)    DORMANT         awaiting OPENAI_API_KEY
  OpenWeatherMap          LIVE
  Google Maps             LIVE
  Africa's Talking SMS    DORMANT         awaiting AFRICASTALKING_API_KEY, AFRICASTALKING_USERNAME
  SMTP Mailer             DORMANT         awaiting EMAIL_USER, EMAIL_PASS
  Cloudinary Media Vault  DORMANT         awaiting CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
  Airtel Money            DORMANT         awaiting AIRTEL_CLIENT_ID, AIRTEL_CLIENT_SECRET, AIRTEL_API_KEY
  NewsAPI                 DORMANT         awaiting NEWS_API_KEY
  JWT Signing             LIVE
  MongoDB Persistence     DORMANT         awaiting MONGO_URI
────────────────────────────────────────────────────────────────────────
  Dormant: 7  Misconfigured: 0  Live: 4
Required for Production
Variable	Purpose
NODE_ENV	Set to production to enable CORS hardening and fatal checks
JWT_SECRET	Session token signing key. Generate with openssl rand -hex 32
CORS_ORIGIN	Allowed origin. Set to https://purveyols-erp.onrender.com, never * in production
Optional Integrations
See .env.example for the full inventory with per-block dormancy behaviour documented inline.

To activate an integration: populate its credentials in the environment, restart the service, and confirm the boot report flips that row from DORMANT to LIVE. No code change is required.

To diagnose an integration: call the authenticated self-test endpoint on the live deployment after login:

bash
curl -X POST https://purveyols-erp.onrender.com/api/integrations/selftest \
  -H "Authorization: Bearer <director-jwt>" | jq
Each provider is probed with a non-destructive, cost-free request (balance check, SMTP handshake, token grant) — no messages sent, no payments initiated.

Integration Status
Integration	Provider	Endpoint	Consumer
SMS	Africa's Talking	api.africastalking.com/version1/messaging	Geofence breach alerts
Mail	SMTP (Gmail)	smtp.gmail.com:465	Safety reports, funding requests
Media Vault	Cloudinary	api.cloudinary.com/v1_1/{cloud}/auto/upload	Site photos, drawing attachments
Payments	Airtel Money	openapi.airtel.africa/merchant/v1/payments	Mobile-money disbursements
News	NewsAPI	newsapi.org/v2/everything	Advertised-projects feed enrichment
AI Primary	Google Gemini	generativelanguage.googleapis.com	Assistant, insights, document parsing
AI Fallback	OpenAI	api.openai.com/v1/chat/completions	Automatic failover on Gemini error
Weather	OpenWeatherMap	api.openweathermap.org/data/2.5	Live Monitoring telemetry, 5-day forecast
Maps	Google Maps Platform	maps.googleapis.com/maps/api/js	Fleet map, project location pins
Persistence	MongoDB Atlas	mongodb+srv://…	Durability mirror for db.json
Detailed wiring documentation: docs/INTEGRATION_WIRING.md

Project Structure
text
purveyols-erp/
├── public/                          # Static assets, PWA manifest, service worker
├── src/
│   ├── api/                         # Axios client and interceptors
│   ├── components/                  # Shared UI — MUI and Tailwind
│   │   ├── CompanyHeader.tsx
│   │   ├── TenderModule.tsx
│   │   ├── OperationsModule.tsx
│   │   ├── LiveMonitoring.tsx
│   │   └── SharePrintUploadDownloadToolbar.tsx
│   ├── config/
│   │   └── integrations.ts          # Single source of truth for integration state
│   ├── hooks/                       # Custom React hooks (geolocation, media, etc.)
│   ├── lib/                         # RBAC, formatting, shared utilities
│   ├── services/                    # Server- and client-side service layer
│   │   ├── aiService.ts
│   │   ├── airtelMoney.ts
│   │   ├── cloudinaryService.ts
│   │   ├── mailService.ts
│   │   ├── newsService.ts
│   │   ├── persistence.ts
│   │   ├── smsService.ts
│   │   └── socketService.ts
│   ├── types.ts                     # Domain model — the canonical type registry
│   ├── views/                       # Page-level modules
│   │   ├── advertised-projects/
│   │   ├── bids/
│   │   └── …
│   └── main.tsx                     # SPA entry
├── docs/
│   ├── CHANGE_POLICY.md             # Non-negotiable rules for contributors
│   └── INTEGRATION_WIRING.md        # Per-variable wiring matrix
├── server.ts                        # Unified API gateway + Vite middleware
├── db.json                          # Primary state store
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
Roles & Permissions
Role	Scope
Director	Full read/write. Exclusive approver for tenders, funding requests, payments above threshold
Manager	Project and operations write. Approver for material requisitions and subcontracts
Civil Engineer	Project read. Drawing and site plan write. BOQ author
Quantity Surveyor	BOQ and tender read/write. Payment verification
Foreman	Site diary, safety report, material request write. Attendance and visitor log
Safety Officer	Safety report and audit write. Read across operations
Procurement Officer	Spare parts, subcontracts, purchase order write
Finance Officer	Payment and cashbook write. Treasury read
Accountant	Full financial module access. Audit log reader
Receptionist	Visitor log and site diary write
Driver	Vehicle logbook write, GPS transmitter
View-Only User	Read across all modules
Permission enforcement is centralised in src/lib/rbac.ts and mirrored server-side. Every mutation is validated against the caller's role before the state store is touched.

Development Workflow
Available Scripts
Command	Description
npm run dev	Start dev server with hot reload on port 3000
npm run build	Compile SPA and bundle server for production
npm run start	Run the production bundle
npx tsc --noEmit	Type-check without emitting
npm run lint	Run ESLint across src/ and server.ts
Contribution Guidelines
This is a live enterprise system with an active production deployment. Read docs/CHANGE_POLICY.md before opening a pull request. Key rules:

No source file deletions. Superseded files are marked @deprecated and retained.

No environment variable deletions. New variables are additive. Renames keep the old name as an alias.

No exported function deletions. Unused exports are marked @deprecated.

No destructive migrations. Boot-time state writes are forbidden; migrations use a run-once guard.

Every integration has a consumer. A variable with no code path is a defect, not cleanup.

Commit message convention:

text
feat(scope): short description
fix(scope): short description
chore(scope): short description
docs(scope): short description
Testing Before Merge
bash
npx tsc --noEmit        # Type safety
npm run build           # Production compile
npm run dev             # Boot and exercise the feature
The self-test endpoint is the fastest way to confirm no integration was broken on the live deployment:

bash
curl -X POST https://purveyols-erp.onrender.com/api/integrations/selftest \
  -H "Authorization: Bearer <token>" | jq '.summary'
Deployment
Render (Recommended)
This project is deployed as a Web Service on Render's free tier.

Fork this repository.

On Render, create a new Web Service connected to your fork.

Runtime: Node · Build command: npm install && npm run build · Start command: npm run start.

Add environment variables under Environment → Environment Variables. Use the Render dashboard for production secrets — never commit them.

Enable Auto-Deploy on the main branch.

Live deployment: https://purveyols-erp.onrender.com

Note on persistence: Render's free tier uses an ephemeral filesystem. db.json is wiped on every deploy. To preserve state across deploys, supply a MONGO_URI — the platform will mirror every write to MongoDB Atlas in addition to the local store. The integration report will display MongoDB Persistence: LIVE once the URI is set.

Docker
A Dockerfile is not yet provided. Contributions welcome.

Manual VPS Deployment
bash
git clone <your-fork>
cd purveyols-erp
npm install
cp .env.example .env
# populate .env with production values
npm run build
NODE_ENV=production npm run start
Serve behind a reverse proxy (nginx, Caddy) terminating TLS. Set CORS_ORIGIN to your public domain.

Security
Credential Hygiene
Production secrets are held exclusively in the hosting provider's environment panel. They are never committed to source control.

.env, .env.local, and any file matching .env.*.local are excluded by .gitignore.

If a credential is exposed (in chat, a screenshot, a log), rotate it at the provider first, then update the deployment. Rotating in Render alone leaves the old value valid at the source.

Application Controls
Authentication: JWT-based sessions signed with JWT_SECRET.

Authorization: Role-based access control enforced at both API and UI layers. Every mutation validates the caller's role against src/lib/rbac.ts.

CORS: Wildcard origins are refused when NODE_ENV=production. The middleware reflects the configured CORS_ORIGIN only.

Audit trail: Every state mutation is recorded with actor identity, role, action, timestamp, and target. The trail is append-only.

Honeypot protection: The tender creation form includes a hidden field that logs bot submissions to the compliance audit trail and quarantines the origin.

Reporting a Vulnerability
Open a private security advisory via GitHub Security Advisories. Do not file a public issue.

Roadmap
□ Migrate primary persistence to MongoDB Atlas for cross-deploy durability
□ Offline sync via IndexedDB for field operations in low-connectivity environments
□ Native mobile shell (Capacitor) wrapping the existing PWA
□ Multi-tenant support for contractor groups
□ Bilingual interface (English / Nyanja / Bemba)
□ Automated regression suite for the tender approval workflow
□ SSO integration (Google Workspace, Azure AD)
Priorities are set by operational demand. Feature requests via Issues.

License
Proprietary. All rights reserved by PURVEYOLS Building & Civil Contractors.

Unauthorised reproduction, distribution, or modification is prohibited. Contact purveyols@gmail.com for licensing enquiries.

<div align="center">
PURVEYOLS Building & Civil Contractors
Plot No. 8, Buchi Road — Northmead · P.O. Box NH 87 · Lusaka, Zambia
Tel: +260 211 235354 · Mobile: +260 977 393879 / +260 965 393879

🌐 purveyols-erp.onrender.com

© 2026 PURVEYOLS Contractors. All rights reserved.

</div> ```
