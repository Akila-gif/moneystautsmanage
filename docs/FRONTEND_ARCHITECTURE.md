# Aura Wealth — Frontend Architecture Guide

## Directory Structure

```text
src/
├── App.tsx                       # Root shell, React.lazy route splitting, global billing banner, modals
├── main.tsx                      # React DOM entry point
├── index.css                     # Apple HIG theme tokens (theme-light / theme-dark), spring animations
├── config/
│   ├── env.ts                    # Public client-safe VITE_* configuration (zero secret API keys!)
│   ├── themeTokens.ts            # 5 live Apple accent color palettes & glass blur helpers
│   └── paymentOptions.ts         # Shared Sri Lankan payment methods & expense category options
├── context/
│   └── AuraAppContext.tsx        # Central app state, live theme/accent sync, REST/fallback & billing state
├── types/
│   ├── api.ts                    # Generic REST envelope (ApiResponse, PaginatedResponse, ApiError)
│   ├── domain.ts                 # Canonical DTO contracts mirrored by aura-core-api
│   └── finance.ts                # Bank notification parser types
├── utils/
│   └── formatters.ts             # formatLkr, formatRs, formatCompactLkr, getInitials, downloadCsv
├── hooks/
│   ├── useApiQuery.ts            # Reusable REST query hook
│   └── useApiMutation.ts         # Reusable REST mutation hook
├── services/
│   ├── api/
│   │   ├── endpoints.ts          # Canonical REST_ENDPOINTS registry
│   │   ├── httpClient.ts         # Bearer JWT client, timeout abort, automatic { data } unwrapping
│   │   ├── financeApi.ts         # Domain API client with offline localStorage demo fallback
│   │   ├── subscriptionApi.ts    # Strict BFF billing client (calls /api/v1/billing/* ONLY)
│   │   └── mockSeedData.ts       # Sri Lankan seed data for offline demo mode
│   ├── ocr/
│   │   ├── imagePreprocessor.ts  # Client-side Canvas grayscale/contrast preprocessing
│   │   ├── clientOcrEngine.ts    # 100% browser-local Tesseract.js WebAssembly worker
│   │   └── receiptParser.ts      # Sri Lankan receipt merchant/total/line-item parser
│   ├── merchants/
│   │   └── merchantClassifier.ts # Auto-classifies Uber, PickMe, Keells, Cargills & custom shops
│   ├── shortcuts/
│   │   └── appleShortcutGenerator.ts # Generates iOS .shortcut XML workflow plists client-side
│   └── notificationService.ts    # Bank SMS/notification regex parser & device capability detector
├── components/
│   ├── common/                   # 23 reusable Apple HIG UI primitives (exported via index.ts)
│   └── layout/                   # WorkstationHeader, SidebarNavigator, FloatingBottomDock
└── features/
    ├── overview/                 # Home landing page (Monthly Spending + Quick Buy Hero)
    ├── spending/                 # MonthlySpendingPage + QuickBuySection (max 6 1-tap items)
    ├── alerts/                   # BankAlertsPage (New Bank Alerts & Scanned Bills)
    ├── bills/                    # BillsMerchantsPage + MerchantFeedsSection
    ├── scanner/                  # BillScannerPage (Camera/OCR) + ManualExpensePanel
    ├── analytics/                # CashflowAnalyticsPage
    ├── automation/               # SmsAutomationPage
    ├── bucketlist/               # BucketListPage (Savings Goals)
    ├── promotions/               # PromotionsPage (Card-matched Sri Lankan Deals)
    ├── wealth/                   # WealthPortfolioPage (Investments & Income Hub)
    ├── copilot/                  # CoPilotDrawer (AI Helper with metered quota display)
    └── settings/                 # SettingsDialog, SettingsStudioContent & modular sub-panels
```

---

## Reusable Common Component Library (`src/components/common/`)

All feature pages MUST build from the shared primitives exported in `src/components/common/index.ts` instead of duplicating raw markup:

| Category | Components | Design Rules |
|---|---|---|
| **Actions** | `Button`, `IconActionButton`, `QuickActionTile` | Tactile `.apple-press` feedback; zero emojis — use `lucide-react` icons only. |
| **Surfaces** | `Card`, `StatCard`, `VisualCardTile`, `InfoBanner` | Uses CSS theme variables (`--bg-surface`, `--bg-muted`, `--border-hairline`) for seamless Light/Dark switching. |
| **Data** | `DataTable`, `MerchantCell`, `Badge`, `BrandLogo`, `ProgressBar`, `EmptyState` | `BrandLogo` renders crisp official brand badges with offline monogram fallback. |
| **Forms** | `TextInput`, `SelectInput`, `ChipSelector`, `SegmentedControl`, `SearchField`, `SettingRow`, `SwitchToggle`, `Slider` | `SegmentedControl` auto-scrolls smoothly on narrow mobile screens to prevent clipping. |
| **Overlays** | `Modal`, `Drawer`, `ToastContainer`, `PageHeader` | `Modal`, `Drawer`, and `SettingsDialog` portal directly to `document.body` so ancestor CSS transforms never trap fixed positioning. Single top-left Back button lives strictly in `WorkstationHeader`. |

---

## Code-Splitting & Bundle Strategy

- `OverviewPage` loads eagerly for instant first paint (focused on **Monthly Spending** and **Quick Buy**).
- All secondary pages, `SettingsDialog`, and `CoPilotDrawer` are lazy-loaded via `React.lazy` + `Suspense` in `src/App.tsx`.
- `vite.config.ts` splits `react-vendor`, `icons-vendor`, and `ocr-vendor` (`tesseract.js`) into long-term cacheable chunks so the main entry stays ~109 kB (`~30 kB` gzip).

---

## Privacy & Security Rules in the Frontend

1. **100% Client-Side Receipt OCR:** Camera frames and uploaded bill photos are preprocessed on `<canvas>` and recognized locally in WebAssembly (`tesseract.js`). Only structured JSON line items (`ScannedBillPayloadDto`) are sent to the backend.
2. **Strict Backend-to-Backend (BFF) Subscription Security:**
   - The frontend **NEVER** communicates directly with `company-subscription-service` and **NEVER** includes `X-Product-Api-Key` in `src/` or `VITE_*` variables.
   - All billing operations (`src/services/api/subscriptionApi.ts`) call `/api/v1/billing/*` on the Finance Backend using only the user's session Bearer JWT.
   - During local development, `vite.config.ts` provides a Node server-side BFF bridge reading `SUBSCRIPTION_PRODUCT_API_KEY` strictly from non-`VITE_` `.env` variables.
3. **End-User vs. Admin Separation:** Regular Aura Wealth users only manage their own personal subscription inside **Settings → Plan & Billing** and **Profile**. The Company Subscription Control Center is strictly a separate internal admin portal.
4. **Production Token Hardening (with `aura-core-api`):** Access tokens live in React memory only (no plaintext financial data in `localStorage` once mock fallback is disabled in production), backed by `HttpOnly; Secure; SameSite=Strict` cookies on Web, iOS Keychain / Android Keystore on Capacitor, and `safeStorage` on Electron.
