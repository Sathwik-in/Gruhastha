# Gruhastha – Household Finance Management Platform (v1.0.1)

**Gruhastha** is a clean, minimalist household finance app for Windows and the web, built for Indian households. Track your monthly income and expenses, manage recurring bills and autopay, review Gmail bill alerts, analyze spending trends, and store important documents in one place.

> **Early Release Notice (v1.0.1):**  
> Gruhastha `1.0.1` is an early release. It is still under active development and needs real-world testing, bug fixes, and additional features. Feedback, issue reports, and contributions are welcome.

---

## Download & Install (Windows)

The easiest way to use Gruhastha is with the Windows installer:

1. Open the **[Releases](https://github.com/Sathwik-in/Gruhastha/releases)** tab on this GitHub repository.
2. Download **`Gruhastha-1.0.1-Setup.exe`**.
3. Run the installer, pick a folder (or keep the default), and click **Install**—it extracts the app, creates shortcuts, and launches Gruhastha automatically.

### Example Login Credentials
Use this pre-loaded sample account to explore the app right away (or create your own household):
- **Email:** `sathya@grihastha.in`
- **Password:** `password123`

---

## What's Inside

- **Home Overview:** Monthly inflow, outflow, net savings, upcoming bill payments, active subscriptions, and a 12-month cash flow chart.
- **Bills & Autopay:** Track utility bills, EMIs, insurance, and subscriptions; mark bills as paid or unpaid with automatic expense syncing.
- **Transactions:** Full transaction ledger with search, filters (month, price range, payment method, category), and 30 entries per page.
- **Analytics:** Income vs. expense trends, category breakdowns, and upcoming expense forecasts.
- **Document Vault:** Categorized locker for leases, insurance, vehicle records, warranties, ID/tax, and medical documents (15 items per page).
- **Gmail Integration:** Optional read-only (`gmail.readonly`) Google OAuth sync to detect bills and receipts for review before saving.
- **Themes & Account:** Light Mode, Dark Mode, and Extra Dark Mode with a WebGL2 Liquid Glass UI, collapsible Account & Password settings, and one-click JSON backup to your `Downloads` folder.

---

## Running From Source (For Developers)

### Development Mode
- **Backend (`http://127.0.0.1:8000`):**
  ```powershell
  python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
  ```
- **Frontend (`http://localhost:5173`):**
  ```powershell
  cd frontend
  npm install
  npm run dev
  ```
  *(Or double-click `start_dev.bat` on Windows.)*

### Build Executable & Installer
```powershell
cd frontend
npm run build
cd ..
pyinstaller "Gruhastha 1.0.1.spec" --noconfirm
```

---

## Privacy & Security
- Passwords are hashed with bcrypt and authenticated using JWT tokens.
- Gmail integration uses encrypted, read-only OAuth tokens and never modifies or sends emails.
- Local data stays stored persistently in SQLite on your device.

---

**Version 1.0.1** · Made for India · © Made by Sathwik Kunapuli
