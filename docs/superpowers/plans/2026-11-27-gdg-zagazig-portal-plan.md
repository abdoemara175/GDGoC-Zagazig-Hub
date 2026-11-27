# GDGoC Zagazig Hub Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the full, bilingual (AR/EN with RTL/LTR), role-based chapter portal for **GDG on Campus Zagazig University** using React, Vite, Tailwind CSS, Firebase (Auth + Firestore + Security Rules), and Google Apps Script (`Code.gs`) for Private Google Sheet sync & `hrgdsczag@gmail.com` email relay, deployed to GitHub Pages (`abdoemara175/GDGoC-Zagazig-Hub`).

**Architecture:** Hybrid Google-native architecture. Static React SPA hosted on GitHub Pages connects to Firebase Auth (admin-provisioned accounts only, no public sign-up) and Cloud Firestore (real-time track tasks, Google Meet sessions, announcements, feedback, progress, and private `Best Members` spotlight). A companion Google Apps Script (`apps-script/Code.gs`) handles Private Google Sheet reporting/backup with HMAC/SHA-256 ID/password hashing and outbound emails from `hrgdsczag@gmail.com`.

**Tech Stack:** React 18, Vite, Tailwind CSS, Firebase JS SDK (`firebase`), `lucide-react`, Vitest + Testing Library, `firestore.rules` (authored via `firestore-rules-author`), Google Apps Script (`Code.gs`), GitHub Actions.

**Spec:** [2026-11-26-gdg-zagazig-portal-design.md](file:///d:/GDG%20Website/docs/superpowers/specs/2026-11-26-gdg-zagazig-portal-design.md)

## Global Constraints
- No public sign-up on the website; all accounts are provisioned by `high_board` / HR.
- Track names (all 18 from `Media/`) **always remain in English** in both Arabic and English UI modes.
- Full bilingual `AR` / `EN` toggle with `dir="rtl"` / `dir="ltr"` layout mirroring.
- `core_team` can only create/manage their own tasks, materials, announcements, and sessions — **zero access** to `feedback` or `Best Members`.
- `Best Members` (1–2 top members per track, optional toggle per track) is visible **only** to `high_board`, `lead`, and `co_lead`.
- `member` reads their own profile, their own `progress`, and their own `feedback` only.
- Google Sheets must remain **Private** (never Share to Web); Apps Script (`Code.gs`) mediates all sheet sync and `hrgdsczag@gmail.com` emails.

## Review Focus
1. **Cross-track isolation:** A `lead`, `co_lead`, `core_team`, or `member` assigned to `AI` must never read or mutate `Backend` tasks, announcements, or feedback.
2. **Feedback & Best Members privacy:** `core_team` and `member` must never read `tracks/{trackId}/private/bestMembers`, and `core_team` must never read/write `feedback`.
3. **Arabic RTL + English Track Names:** Switching to Arabic flips `document.documentElement.dir = 'rtl'` and translates UI labels, while keeping `AI`, `UI-UX`, `Cyber Security`, etc. in English.
4. **Demo Mode fallback:** When Firebase env vars are empty, the app boots cleanly in LocalStorage Demo Mode with sample High Board, Lead, Core Team, and Member accounts.
5. **UTF-8 BOM CSV Export:** Exported HR/Lead CSV files open in Excel and Google Sheets with zero garbled Arabic characters.

---

### Task 1: Scaffold Vite + React + Tailwind + Assets & Firebase Config
**Files:**
- Create: `package.json`, `vite.config.js`, `index.html`, `src/main.jsx`, `src/index.css`, `src/config/tracks.js`, `src/config/firebase.js`
- Copy: `Media/*.jpg` → `public/media/*.jpg`
- Test: `npm run build`

- [ ] **Step 1:** Initialize Vite + React + Tailwind CSS + `firebase` + `lucide-react` + `vitest`.
- [ ] **Step 2:** Copy `Media/*.jpg` to `public/media/` and configure `vite.config.js` with `base: '/GDGoC-Zagazig-Hub/'` for GitHub Pages.
- [ ] **Step 3:** Create `src/config/tracks.js` with all 18 tracks/committees (`AI`, `Backend`, `Cloud`, `CS50`, `Cyber Security`, `Flutter`, `Frontend`, `Robotics`, `UI-UX`, `BD`, `Branding`, `Content`, `Graphic Design`, `HR`, `Marketing`, `Network`, `Photography`, `Video Editing`) mapped to their `public/media/` images and GDG colors.
- [ ] **Step 4:** Verify `npm run build` succeeds.

### Task 2: Bilingual i18n (`AR`/`EN` + `RTL`/`LTR`) & Season 5 Theme System
**Files:**
- Create: `src/i18n/translations.js`, `src/context/LanguageContext.jsx`
- Test: `src/i18n/translations.test.js`

- [ ] **Step 1:** Write failing test verifying `en` and `ar` dictionaries have matching keys and `dir` switches between `ltr` and `rtl`.
- [ ] **Step 2:** Implement `translations.js` and `LanguageContext.jsx` + Season 5 paper-craft Tailwind utilities in `src/index.css`.
- [ ] **Step 3:** Run Vitest and verify pass.

### Task 3: Firestore Security Rules (`firestore.rules`) & Firebase Setup
**Files:**
- Create: `firestore.rules`, `firebase.json`
- Delegate rules authoring to `firestore-rules-author` subagent per project rules.

- [ ] **Step 1:** Author `firestore.rules` covering `users`, `tracks`, `tracks/{trackId}/private/bestMembers`, `tasks`, `progress`, `feedback`, `announcements`, `sessions` with strict role & `trackIds` isolation.
- [ ] **Step 2:** Deploy or validate rules with Firebase CLI.

### Task 4: Data Layer (Firebase + Demo Mode + Secondary Auth Provisioning)
**Files:**
- Create: `src/services/api.js`, `src/services/demoBackend.js`, `src/services/csvExport.js`
- Test: `src/services/demoBackend.test.js`, `src/services/csvExport.test.js`

- [ ] **Step 1:** Write failing tests for role permissions (`high_board`, `lead`, `co_lead`, `core_team`, `member`), `Best Members` visibility, `core_team` feedback restriction, and UTF-8 BOM CSV export.
- [ ] **Step 2:** Implement `demoBackend.js`, `api.js` (Firebase Firestore/Auth + secondary Auth app for admin user creation), and `csvExport.js`.
- [ ] **Step 3:** Run Vitest and verify pass.

### Task 5: 4 Role-Specific Dashboards & UI Components
**Files:**
- Create: `src/context/AuthContext.jsx`, `src/pages/LoginPage.jsx`, `src/components/Navbar.jsx`, `src/components/HighBoardDashboard.jsx`, `src/components/TrackWorkspace.jsx`, `src/components/CoreTeamDashboard.jsx`, `src/components/MemberDashboard.jsx`, `src/components/SessionsTab.jsx`, `src/components/BestMembersCard.jsx`, `src/components/AdminUsersModal.jsx`, `src/App.jsx`

- [ ] **Step 1:** Build `LoginPage.jsx` (no public Sign Up, Season 5 paper-craft branding, Demo Mode quick-fill buttons for testing).
- [ ] **Step 2:** Build `HighBoardDashboard.jsx` (18-track overview KPIs, user/role provisioning + CSV bulk import, UTF-8 BOM CSV export, `Best Members` overview, email broadcast trigger).
- [ ] **Step 3:** Build `TrackWorkspace.jsx` (Lead/Co-Lead full track view + `Best Members` toggle), `CoreTeamDashboard.jsx` (tasks/materials/sessions only), `MemberDashboard.jsx` (tasks, Google Meet sessions, personal feedback, status toggle), and `SessionsTab.jsx` (General Google Meet + track sessions).
- [ ] **Step 4:** Verify `npm run build` and `npm test` pass cleanly.

### Task 6: Google Apps Script Companion (`apps-script/Code.gs`) & GitHub Pages CI/CD
**Files:**
- Create: `apps-script/Code.gs`, `apps-script/README.md`, `.github/workflows/deploy.yml`

- [ ] **Step 1:** Write `apps-script/Code.gs` for Private Google Sheet sync, HMAC/SHA-256 ID & password hashing, and `hrgdsczag@gmail.com` email notifications via `MailApp`.
- [ ] **Step 2:** Create `.github/workflows/deploy.yml` to build and deploy `dist/` to GitHub Pages on push to `main`.
- [ ] **Step 3:** Run full test suite + production build, commit, and push to `abdoemara175/GDGoC-Zagazig-Hub`.
