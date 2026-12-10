# Aura Wealth — Commercial Backend, Security & AI Microservice Architecture

## Multi-Container Commercial SaaS Topology

Aura Wealth is architected as a **public multi-tenant commercial product** (Web, Electron Desktop, iOS & Android) backed by **3 isolated Docker containers**:

```mermaid
flowchart LR
    subgraph Clients["Public Multi-Platform Clients"]
        App["Aura Wealth Frontend<br/>(Web PWA | iOS | Android | Electron)"]
        Phone["iPhone Shortcut / Android SMS"]
    end

    subgraph C1["Container 1: aura-core-api (Public Gateway — Node.js + Fastify + TS)"]
        Auth["JWT + Refresh + Device Sessions"]
        Ledger["Monthly Spending, Envelopes, Quick Buy (max 6) & OCR Commit"]
        SMS["3-Way SMS Router (Expense | OTP | Private Promo)"]
        BillingBFF["Billing BFF (/api/v1/billing/*) + @company/subscription-sdk"]
        AIGate["PII Redactor + AI Circuit Breaker"]
    end

    subgraph C2["Container 2: aura-ai-service (PRIVATE Internal Only — Python 3.13 + FastAPI)"]
        ML["Tier 1: CPU Classical ML (EWMA/LightGBM Forecasts, Isolation Forest Anomalies, Recurring/Koko Detector)"]
        Match["Tier 2: Bucket List <-> Promo Semantic Matcher & LK Web Scraper"]
        LLM["Tier 3: Pluggable Gemini API CoPilot (Zero-Data-Retention)"]
    end

    subgraph C3["Container 3: company-subscription-service (Separate Company Repo — Node.js + Fastify)"]
        SubEngine["Multi-Product Packages, Trial & Grace Lifecycle, PayHere/Stripe/IAP"]
        AdminUI["Separate Company Admin Control Center (RBAC + 2FA)"]
    end

    App -->|"User Bearer JWT ONLY"| Auth
    Phone -->|"256-bit Webhook Secret"| SMS
    Auth --> Ledger
    Auth --> BillingBFF
    Auth --> AIGate

    BillingBFF -->|"Private Net + Server X-Product-Api-Key"| SubEngine
    SubEngine -.->|"Signed HMAC Webhook"| BillingBFF
    AIGate -->|"Private Net + X-Internal-Service-Key (Zero PII)"| ML
    AIGate --> Match
    AIGate --> LLM
    AdminUI --> SubEngine
```

---

## Core Security & Privacy Architecture

1. **Zero Direct Frontend-to-Microservice Calls (Strict BFF Rule):**
   - Frontend clients **never** call `company-subscription-service` or `aura-ai-service` directly and **never** ship `X-Product-Api-Key` or `X-Internal-Service-Key`.
   - `aura-core-api` verifies the user's JWT, derives `userId` strictly server-side (preventing BOLA / horizontal privilege escalation), and talks to internal containers over the private Docker network.
2. **4-Tier Financial Data Classification:**
   - **Tier 0 (Never Store):** Full 16-digit card numbers (PAN), CVV, banking passwords, raw receipt images (OCR runs 100% client-side), and persistent Bank OTPs (OTPs stay in 90-second volatile TTL memory only and are masked as `******` if logged).
   - **Tier 1 (AES-256-GCM Envelope Encrypted + Masked):** Sri Lankan `nicNumber`, `cdsBrokerAccount`, `phone`/`smsPhone`, `accountHandle`, and hashed secrets (`Argon2id`/`bcrypt` passwords, SHA-256 `webhookSecret` & refresh tokens).
   - **Tier 2 (Multi-Tenant Isolated + DB Encrypted + PostgreSQL RLS):** `ExpenseTransaction`, `Envelope`, `QuickExpensePreset`, `SinkingFund`, `AssetPillar`, `IncomeStream`, `UserPromotion`.
   - **Tier 3 (Preferences):** Theme, glass blur, accent color, display format.
3. **Zero-PII AI Privacy Firewall:** Before `aura-core-api` calls `aura-ai-service` or Gemini, all PII (name, email, phone, NIC, account numbers, raw SMS) is stripped — only anonymized category totals, percentages, and goal targets cross the AI boundary.
4. **Sri Lanka PDPA (Act No. 9 of 2022) & OWASP API Top 10:** Mandatory `userId` scoping on every Prisma query + PostgreSQL RLS, UUIDv7 IDs, refresh-token reuse detection kill-switch, redacted `pino` logs, `GET /api/v1/account/export`, and cryptographic erasure on `DELETE /api/v1/account`.

---

## Database Strategy & Key EER Models (`aura-core-api`)

- **ORM:** Prisma ORM — **SQLite** for zero-setup local dev, migrating seamlessly to managed **PostgreSQL** (Neon / Supabase / RDS) in production.
- **Core Entities:**
  - Identity & Access: `User`, `DeviceSession` (Web/iOS/Android/Desktop), `UserSettings`, `AuditLog`.
  - Financial Instruments: `BankAccount`, `PaymentCard` (`last4` only), `PaymentGateway` (Koko, Mintpay, FriMi, Genie, PayHere, LankaQR).
  - Spending & Budgets: `Envelope` (`@@unique([userId, categoryKey])`), `QuickExpensePreset` (max 6 per user), `ExpenseTransaction` (`SMS_ALERT | OCR_RECEIPT | QUICK_BUY | MANUAL`, `@@unique([userId, dedupeHash])`), `ScannedLineItem`.
  - Wealth & Goals: `AssetPillar`, `IncomeStream`, `SinkingFund`, `SurplusRule`.
  - Dual-Source Promotions & AI:
    - `ScraperSource` + **`GlobalPromotion`** (shared web-scraped Sri Lankan deals catalog — stored once across all users).
    - **`UserPromotion`** (strictly private per `userId` — extracted from the user's own incoming promo SMS; never leaked into `GlobalPromotion`).
    - **`BucketPromotionMatch`** (links `SinkingFund` ↔ `GlobalPromotion` or `UserPromotion` with `matchScore`, `estimatedSavingsLkr`, `discountedTargetLkr`, `buyNowUnlocked`, `aiReason`).
    - `CoPilotMessage` & `AiInsight`.

---

## 3-Tier Hybrid AI & Dual-Source Bucket List Promotion Matching (`aura-ai-service`)

1. **Tier 1 — Own Classical ML Models (100% CPU inside `ai-service`, `$0`/call, `<20ms`, Private):**
   - End-of-month spend & category forecasting (EWMA/Holt-Winters → LightGBM with Sri Lankan payday & festival calendar features).
   - Overspend & anomaly detection (Modified Z-Score + `IsolationForest`).
   - Recurring bill & Koko/Mintpay 3x BNPL installment predictor + exact Bucket List goal ETA simulator.
2. **Tier 2 — Fast Sri Lankan Classifier + Bucket List ↔ Promo Matcher:**
   - **3-Way SMS Intent Router:** Classifies incoming phone SMS into `EXPENSE_DEBIT`, `BANK_OTP` (90s volatile TTL), or `PROMO_OFFER` (private extraction into `UserPromotion`).
   - **3-Stage Bucket List Matcher:**
     1. *Eligibility Hard Filter (SQL):* Matches user's actual linked banks/cards/Koko/Mintpay & non-expired offers across both `GlobalPromotion` and private `UserPromotion`.
     2. *Local CPU Semantic + Savings Scoring (`all-MiniLM-L6-v2` embeddings):* Scores semantic match (50%), card eligibility (20%), exact LKR savings & `buyNowUnlocked` check (20%), and expiry urgency (10%).
     3. *Gemini Fine-Print Verification (Top Matches):* Filters hidden card exclusions and generates a 1-sentence actionable deal alert.
3. **Tier 3 — Pluggable LLM Adapter (Google Gemini 2.5 Flash / Flash-Lite, Paid Zero-Retention Tier):**
   - Powers conversational **AI CoPilot** (English, Sinhala & Tamil) grounded strictly on Tier-1 pre-computed numbers (zero hallucinated math) with deterministic offline fallback.

---

## Build & Integration Status

- **Container #3 (`company-subscription-service` + Admin Control Center + `@company/subscription-sdk`):** Built and verified in standalone Git repo `subscription-platform/` (4/4 Vitest integration tests passing, Dockerfiles ready).
- **Aura Wealth Frontend (`src/`):** Refactored with 23 shared Apple HIG components, route code-splitting, 1-tap Quick Buy Bento, and live server-side BFF billing integration (`/api/v1/billing/*`).
- **Next Implementation Phases (Pending Go-Ahead):** Container #1 (`aura-core-api`) → Container #2 (`aura-ai-service`).
