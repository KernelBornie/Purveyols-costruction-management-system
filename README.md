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

[Live Application](https://purveyols-erp.onrender.com) · [Report Issue](https://github.com/KernelBornie/Purveyols-costruction-management-system/issues) · [Change Policy](docs/CHANGE_POLICY.md)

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
