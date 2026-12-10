# Aura Wealth — Multi-Platform Personal Finance & AI Wealth Suite

**Aura Wealth** is a commercial, Apple HIG–styled personal finance, monthly spending, receipt OCR, bank SMS auto-capture, wealth portfolio, bucket list, and AI CoPilot application targeting **Web (PWA)**, **iOS & Android (Capacitor)**, and **Windows & macOS (Electron)**.

---

## Key Features

- **Monthly Expenses First (Home Overview):** Hero **Monthly Spending** budget tracker paired with a **Quick Buy (max 6 items)** 1-tap instant expense box, category budget envelopes, and Keells/Cargills grocery breakdown.
- **1-Tap Quick Buy Presets:** Predefine up to 6 everyday items (Coffee, Lunch, PickMe Ride, Fuel, Reload, etc.) inside **Monthly Spending** and log them in a single click from **Home**.
- **100% Client-Side Private Receipt OCR:** Live auto-opening camera with hardware flash/torch toggle and on-device `tesseract.js` WebAssembly OCR — receipt photos never leave the user's device.
- **Sri Lankan Bank, Card & BNPL Ecosystem:** Built-in support for Commercial Bank, Sampath, HNB, NTB, BOC, CSE, Visa/Mastercard/Amex, Koko, Mintpay, FriMi, Genie, PayHere, LankaQR, Uber/Uber Eats, PickMe/PickMe Food, Keells, and Cargills.
- **Phone Bank SMS Auto-Capture:** Native Android SMS/Notification support and a built-in **Apple Shortcuts (`.shortcut`) generator** for iPhone Personal Automations inside **Settings → Configuration (SMS & FX)**.
- **Bucket List & Promotions:** Savings goal tracker with top-ups and a card-matched Sri Lankan promotions feed (designed for AI Bucket List ↔ Promotion matching).
- **Self-Service Plan & Billing (Strict BFF Security):** End-user subscription management (**Settings → Plan & Billing** & **Profile**), live trial/grace banners, and metered AI CoPilot quotas integrated server-to-server with the standalone **`company-subscription-service`** container.
- **Cupertino Light / Midnight Dark / Auto Theme:** Live Glass Blur slider (`0–40px`), 5 live System Accent Colors, desktop dual-pane Settings, and native iOS drill-down Settings on mobile.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, TypeScript, Vite 5, Tailwind CSS, `lucide-react`, `tesseract.js` |
| **Mobile** | Capacitor 6 (iOS & Android) |
| **Desktop** | Electron (Windows MSIX & macOS MAS) |
| **Planned Core Backend** | `aura-core-api` — Node.js + TypeScript + Fastify + Zod + Prisma |
| **Planned AI Microservice** | `aura-ai-service` — Python 3.13 + FastAPI (3-Tier Hybrid Classical ML + Gemini API) |
| **Company Billing Container** | Separate repo: `company-subscription-service` + Admin Control Center (`@company/subscription-sdk`) |

---

## Quick Start (Local Development)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Server-Only Dev Environment (Optional — for Live Billing BFF Sync)
Copy `.env.example` to `.env` and fill in your local server-only values (never prefix secret API keys with `VITE_`):
```bash
cp .env.example .env
```

### 3. Run Locally
```bash
npm run dev
```
App runs at `http://localhost:5173/` (and is pre-configured to allow `ngrok` HTTPS tunnels for iPhone/Android mobile testing).

### 4. Production Build & Multi-Platform Commands
```bash
npm run build                # TypeScript check (tsc -b) + Vite production bundle
npm run preview              # Preview production bundle
npm run cap:sync             # Build + sync Capacitor iOS / Android projects
npm run build:windows-store  # Build Windows MSIX package via Electron
npm run build:mac-store      # Build macOS MAS package via Electron
```

---

## Documentation

- [**Frontend Architecture & Component Library**](./docs/FRONTEND_ARCHITECTURE.md) — Folder layout, all 23 reusable Apple HIG components, private OCR flow, routing, and strict BFF billing security rules.
- [**Backend, Security & AI Microservice Architecture**](./docs/BACKEND_AND_AI_ARCHITECTURE.md) — 3-container commercial SaaS topology, EER diagrams, AES-256-GCM / OWASP / PDPA security blueprint, 3-Tier Hybrid AI predictions, and Dual-Source Bucket List ↔ Promotion matching.
