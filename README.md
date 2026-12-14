# Gruhastha – Household Finance Management Platform (v1.0.1)

**Gruhastha** is a modern, minimalist household finance management web and desktop application built for Indian households. It brings together monthly cash flow tracking, bills and autopay management, transaction history, Gmail bill detection, financial analytics, and a categorized document vault inside a unified WebGL2 Liquid Glass interface.

> **Early Release Notice (v1.0.1):**  
> This is an early release of Gruhastha. There is still significant need for thorough testing, active development, bug fixes, and expanding features across modules. Feedback, issue reports, and contributions are welcome.

---

## Features & Highlights

- **Home Overview & Cash Flow Analysis**
  - Clean overview of net monthly savings, monthly inflow, monthly outflow, bills due within 7 days, outstanding bills, and active recurring subscriptions.
  - 12-month cash flow visualization comparing inflow and outflow trends.
  - Upcoming Bill Payments list with quick one-click bill settlement.
- **Bills & Autopay Management**
  - Track electricity, water, broadband, LPG, loan EMIs, insurance premiums, and recurring obligations.
  - Filter by **All Bills**, **Due & Pending**, **Paid & Cleared**, and **Autopay**.
  - View detailed bill records, edit or delete bills, mark bills as paid (automatically logging an expense), or mark paid bills as unpaid (reverting the auto-logged expense).
- **Dedicated Transactions Page**
  - Full ledger of household inflow and outflow entries with live search, type filters (**All**, **Inflow**, **Outflow**), and an expandable filter panel for **Month**, **Price Range** (presets and custom min/max), **Payment Method**, and **Category**.
  - Paginated view displaying **30 entries per page**.
- **Analytics & Forecasting**
  - Monthly income vs. expense comparisons, category-wise expense breakdowns, recurring commitment totals, and estimated upcoming monthly obligations.
- **Document Vault**
  - Categorized storage for **Agreements & Leases**, **Insurance Policies**, **Vehicle Records**, **Warranty Cards & Invoices**, **Identity & Tax**, **Medical Records**, and **Others**.
  - Search, category filtering, list and grid views, document preview modal, expiry reminders, and **15-item-per-page pagination**.
- **Gmail Integration (Read-Only OAuth)**
  - Connect a Google account via official OAuth 2.0 (`gmail.readonly`) to scan for utility bills, EMIs, and payment receipts.
  - Review, edit, approve, or ignore detected items before adding them to your financial records.
- **Account & Theme Customization**
  - Three-mode theme system: **Light Mode**, **Dark Mode**, and **Extra Dark Mode**, with a custom WebGL2 Liquid Glass shader for Dark themes.
  - Floating bottom navigation bar that minimizes to the active icon on idle and expands smoothly on hover.
  - Collapsible **Account** settings for updating profile picture, full name, household name, phone number, and password (with current-password verification), plus **Forgot Password** support on the login screen.
  - One-click **JSON Export** saving backups directly to your `Downloads` folder, and persistent SQLite storage across sessions.

---

## Architecture

```
grihastha/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, SQLite migrations & SPA serving
│   │   ├── config.py            # Settings, persistent AppData DB path & OAuth config
│   │   ├── database.py          # SQLAlchemy engine & session factory
│   │   ├── models.py            # ORM models (Users, Households, Expenses, Bills, Documents, etc.)
│   │   ├── schemas.py           # Pydantic request/response schemas
│   │   ├── auth.py              # JWT auth & password hashing
│   │   ├── seed_data.py         # Sample Indian household seed data
│   │   └── routers/             # Auth, Households, Expenses, Bills, Analytics, Documents, Gmail
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/            # Login, Registration & Forgot Password
│   │   │   ├── dashboard/       # Home Overview, Upcoming Bill Payments & Cash Flow
│   │   │   ├── bills/           # Bills & Autopay Management + Gmail Review
│   │   │   ├── transactions/    # Paginated Transactions Ledger & Filters
│   │   │   ├── analytics/       # Financial Insights & Trends
│   │   │   ├── documents/       # Paginated Document Vault & Preview
│   │   │   ├── settings/        # Account, Password, Gmail OAuth, Theme & JSON Export
│   │   │   ├── layout/          # Header, Live Clock, Profile Menu & Bottom Navigation
│   │   │   ├── ui/              # Reusable UI primitives
│   │   │   └── wizard/          # First-time Household Setup Wizard
│   │   ├── context/             # AuthContext, HouseholdContext, ThemeContext
│   │   ├── services/            # API client
│   │   └── utils/               # INR/date formatters & WebGL2 Liquid Glass renderer
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── desktop_app.py               # PyWebView desktop launcher
├── Gruhastha 1.0.1.spec         # PyInstaller build specification
├── run.bat                      # Production launch script
├── start_dev.bat                # Development launch script (FastAPI + Vite)
└── README.md
```

---

## Quick Start

### 1. Run in Development Mode
- Backend (`http://127.0.0.1:8000`):
  ```powershell
  python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
  ```
- Frontend (`http://localhost:5173`):
  ```powershell
  cd frontend
  npm install
  npm run dev
  ```
  *(Or double-click `start_dev.bat` on Windows.)*

### 2. Build Desktop Executable (Windows)
```powershell
cd frontend
npm run build
cd ..
pyinstaller "Gruhastha 1.0.1.spec" --noconfirm
```
The compiled executable is generated in `dist/Gruhastha 1.0.1/Gruhastha 1.0.1.exe`.

### Example Account Credentials
- **Email:** `sathya@grihastha.in`
- **Password:** `password123`

---

## Privacy & Security
- Passwords are hashed with bcrypt and authenticated via JWT tokens.
- Gmail integration uses read-only (`gmail.readonly`) OAuth tokens encrypted at rest and never modifies or sends emails.
- Medical and private documents remain excluded from Gmail extraction.

---

**Version 1.0.1** · Made for India · © Made by Sathwik Kunapuli
