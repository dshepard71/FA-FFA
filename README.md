# FA FFA — Chapter Portal

Role-based FFA chapter management portal built with React, Vite, Tailwind CSS, Firebase (free Spark plan), and Google Drive storage.

## Features

- **Multi-Seat Role System (Small-Chapter Friendly):**
  - **Ag Teachers / Advisors:** Full admin access, multi-advisor collaboration notes, and User & Role management.
  - **Officers:** Can hold **one or multiple positions** at the same time (e.g., Secretary + Treasurer). Assigned seats automatically unlock:
    - **President & Vice President:** Leadership & Committee Hub + POA management.
    - **Secretary:** Official FFA Agenda Builder (print/PDF), Meeting Minutes, and Attendance records.
    - **Treasurer:** Income/Expense Ledger, Google Drive receipts, Monthly Treasurer's Report (print/PDF), and Dues tracker.
    - **Reporter:** Chapter News & Announcements (publishes to Home feed), newsletter/media drafts, and photo uploads.
    - **Sentinel:** Meeting Room & FFA Paraphernalia Setup Checklists and Guest Sign-In Log.
  - **Members:** Program of Activities (POA), CDE & LDE catalog with sign-ups/progress/notes, and SAE project & hours tracker.
- **Light & Dark Mode:** Clean FFA National Blue & Corn Gold light theme by default, with a one-click Dark Mode toggle.
- **Future-Ready (Phase 2):** Data model reserves `alumni` and `executive_board` roles.

## Quick Start (Local Preview Mode)

```bash
npm install
npm run dev
```

Without a `.env` file, the app runs in **Local Demo Mode** using `localStorage` with a role switcher in the top bar so you can test Advisor, dual-seat Officer, and Member views immediately.

## Connecting Live Firebase (Free Spark Plan)

1. Create a Firebase project on the free **Spark** plan.
2. Enable **Authentication → Email/Password** and **Firestore Database**.
3. Copy `.env.example` to `.env` and paste your Firebase Web App credentials.
4. Deploy `firestore.rules` (and hosting) via Firebase CLI:
   ```bash
   npm run build
   firebase deploy
   ```
5. The very first user who creates an account in your live Firebase project is automatically assigned as **Ag Teacher / Advisor** so you can manage all other roles from **Advisor & Admin → Users & Roles**.

## Connecting Google Drive Storage (Free, No Blaze Needed)

Follow the 6-step instructions at the top of `docs/google-drive-bridge.gs` to deploy the free Google Apps Script Web App under your personal Google account, then paste the `/exec` URL into **Advisor & Admin → Google Drive & Setup** (or `VITE_GOOGLE_DRIVE_BRIDGE_URL` in `.env`).
