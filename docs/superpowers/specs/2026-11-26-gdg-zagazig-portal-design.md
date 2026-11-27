# GDG on Campus Zagazig University — Chapter Portal Design

**Date:** 2026-11-26  
**Status:** Draft (Pending Builder Check & User Approval)  
**Workspace:** `d:\GDG Website`

---

## 1. Intent & Why

Scale the existing `Robotics-Lab` portal pattern (a static web app with role-based tasks, sessions, announcements, feedback, and live updates) from a single Robotics committee (3 sub-tracks) into a unified, production-grade **Chapter Portal** for **GDG on Campus - Zagazig University**.

The portal gives High Board leadership, Track/Committee Leads, Co-Leads, Core Team members, and Students (Members) a single source of truth for track tasks, session recordings, announcements, progress tracking, and instructor feedback—hosted statically on GitHub Pages (or Firebase Hosting) with zero server maintenance and a free-tier Google/Firebase backend.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **4-Tier Role Hierarchy + High Board Oversight:**
  - `high_board`: Chapter Lead, Managerial Lead, Technical Lead, Technical Co-Lead, HR Leads & HR Co-Leads — full visibility and management across **all** technical tracks and non-technical committees.
  - `lead`: Track or Committee Lead — full management scoped to their assigned `trackIds` (including member progress, feedback, and optional `Best Members` spotlight).
  - `co_lead`: Track or Committee Co-Lead — assists the Lead with management scoped to their assigned `trackIds` (including member progress, feedback, and `Best Members`).
  - `core_team`: Trainees preparing for leadership — scoped strictly to **posting tasks, announcements, materials, and sessions** within their assigned `trackIds` (no feedback or `Best Members` access, no member management).
  - `member` (Students): View tasks, sessions, and announcements for their assigned `trackIds`; update their own task progress (`To do`, `In progress`, `Done`) and submission links; view **their own** feedback.
- **All Chapter Tracks & Committees (18 from `Media/`):**
  - **Technical Tracks (9):** `AI`, `Backend`, `Cloud`, `CS50`, `Cyber Security`, `Flutter`, `Frontend`, `Robotics`, `UI-UX`.
  - **Non-Technical / Managerial Committees (9):** `BD`, `Branding`, `Content`, `Graphic Design`, `HR`, `Marketing`, `Network`, `Photography`, `Video Editing`.
  - Extensible via Firestore `tracks` collection, with each track's Season 5 (`S5`) visual badge from `Media/`. **Track names always remain in English** in both Arabic and English UI modes.
- **Official Outbound Email:** `hrgdsczag@gmail.com` (via Google Apps Script mail relay / webhook on the official account so the portal remains on Firebase Spark free tier).
- **Google-Native Free Backend:** Firebase (Authentication + Cloud Firestore + Firestore Security Rules) on the Spark (free) plan, ensuring real-time updates and no free-tier auto-pausing.
- **HR & Leadership Reporting:** One-click CSV export (UTF-8 with BOM for Arabic compatibility in Google Sheets/Excel) of member progress, completion rates, and feedback summaries.
- **Instant Demo Mode:** LocalStorage-backed demo mode when Firebase config is empty, allowing UI testing without live credentials.

### Non-Goals
- Public open sign-up without authorization (anyone on the internet creating a student account).
- Custom paid backend servers (Node.js/Python REST APIs) or Cloud Functions requiring the Firebase Blaze (pay-as-you-go) plan.
- Storing passwords in Google Sheets or client-side code.

### Anti-Goals
- **No Client-Only Security:** Never rely on hiding UI buttons alone; all access control must be enforced server-side in `firestore.rules`.
- **No Cross-Track Data Leaks:** A `lead`, `co_lead`, `core_team`, or `member` must not read or mutate tasks/feedback outside their assigned `trackIds`, and a `member` must never read another student's feedback.

---

## 3. Constraints

- **Hosting:** Static SPA deployed to GitHub Pages (via GitHub Actions) or Firebase Hosting.
- **Backend Tier:** Firebase Spark (free) plan — no Cloud Functions (`onCall`/triggers) required; all role and track authorization must work via `firestore.rules` reading `/users/$(request.auth.uid)`.
- **Security Rules Authoring:** `firestore.rules` must be authored/verified using the `firestore-rules-author` specialist workflow.
- **Bilingual Support (i18n + RTL/LTR):** Full Arabic and English UI toggle (`ar` / `en`) with automatic `dir="rtl"` / `dir="ltr"` layout mirroring, logical Tailwind spacing (`ms-`, `me-`, `ps-`, `pe-`), Cairo + Nunito typography, and Arabic-safe UTF-8 BOM CSV export.
- **UI Direction (GDG Zagazig Season 5):** Upgraded modern dashboard building on the `Robotics-Lab` warm paper & crisp ink border style blended with the **Season 5 (`S5`)** torn-paper scrapbook aesthetic, Google's 4 brand colors (`#4285F4`, `#EA4335`, `#FBBC04`, `#34A853`), and the 18 track/committee badges from `Media/`.

---

## 4. Approaches Considered

1. **React + Vite + Tailwind CSS + Firebase (Auth + Firestore + Rules) + CSV/Sheets Export (Selected)**
   - *Pros:* Clean component architecture for 12+ tracks and 5 permission levels, fast SPA navigation, easy for the GDG Web team to maintain, real-time Firestore listeners, Spark free tier never sleeps.
   - *Trade-off:* Requires a build step (`npm run build`), automated via GitHub Actions on push to `main`.
2. **Vanilla HTML/CSS/JS (Single-File) + Firebase**
   - *Pros:* Zero build step.
   - *Trade-off:* Unmaintainable once expanded to multi-track dashboards, High Board analytics, user management, and CSV exports.
3. **React + Vite + Supabase (PostgreSQL + RLS)**
   - *Pros:* Relational SQL queries.
   - *Trade-off:* Free tier pauses inactive projects; user preferred a free Google-native tool (Firebase).

---

## 5. Architecture & Data Model

### 5.1 Frontend Structure (4 Role-Specific Dashboards)
- **Tech Stack:** React 18+, Vite, Tailwind CSS (RTL/LTR logical utilities), `firebase` JS SDK v10/11 (modular), `lucide-react` for icons.
- **Core Views:**
  - **Login Screen (No Public Sign-Up):** Username or email + password sign-in (maps `username` → `username@gdg-zagazig.app` if no `@` is entered). Public self-registration is completely removed.
  - **1. High Board Full Dashboard (`high_board`):** Cross-track KPIs across all 18 tracks & committees, track switcher, user/role management (add/deactivate/bulk CSV import), outbound communications (`hrgdsczag@gmail.com` relay), and UTF-8 BOM CSV export.
  - **2. Track / Committee Lead Dashboard (`lead` & `co_lead`):** Full management scoped to their assigned `trackIds` (create/edit/delete tasks, Google Meet sessions, announcements, feedback, view track member progress, and optionally pick/toggle 1–2 **Best Members** visible to `high_board` & `lead`/`co_lead` only).
  - **3. Core Team Focused Dashboard (`core_team`):** Streamlined view strictly for posting tasks, materials, session links, and announcements in their assigned `trackIds` (edit/delete scoped to their own authored items; no access to feedback, `Best Members`, or member evaluations).
  - **4. Member / Student View (`member`):** Clean, simple workspace showing their track's tasks, Google Meet session links, their own personal feedback, and status toggle (`To do` / `In progress` / `Done`) + optional submission link.
  - **Sessions Tab:** General chapter sessions (readable by all active users, managed by `high_board`) + track-specific lecture recordings and extra links.

### 5.2 Firestore Data Model
- `tracks/{trackId}`: `{ name: string, category: 'technical' | 'committee', color: string, order: number, active: boolean, showBestMembers: boolean, bestMemberIds: string[] }`
- `users/{uid}`: `{ name: string, username: string, email: string, role: 'high_board' | 'lead' | 'co_lead' | 'core_team' | 'member', title: string, trackIds: string[], active: boolean, createdAt: timestamp }`
- `tasks/{taskId}`: `{ trackId: string, title: string, description: string, links: string[], deadline: string (YYYY-MM-DD), createdBy: string, createdByName: string, createdAt: timestamp }`
- `progress/{taskId}_{studentId}`: `{ taskId: string, trackId: string, studentId: string, status: 'To do' | 'In progress' | 'Done', submissionLink: string, updatedAt: timestamp }`
- `feedback/{feedbackId}`: `{ trackId: string, taskId: string, studentId: string, text: string, authorId: string, authorName: string, createdAt: timestamp, updatedAt: timestamp }`
- `announcements/{annId}`: `{ trackId: string, title: string, body: string, authorId: string, authorName: string, createdAt: timestamp }`
- `sessions/{sessionId}`: `{ trackId: string ('general' | trackId), title: string, link: string (Google Meet / recording link), extraLinks: string[], date: string (YYYY-MM-DD), time: string (HH:MM), authorId: string, authorName: string, createdAt: timestamp }`

### 5.3 Account Provisioning (Admin-Only)
- Public self-registration is disabled in Firebase Auth and removed from the website UI.
- **High Board / HR** provisions all user accounts (email + initial password + role + `trackIds`) via an in-app **Add Member / Bulk CSV Import** tool (using a secondary Firebase Auth app instance so the admin's session isn't replaced) or via a local `firebase-admin` seeding script.
- Soft deactivation (`active: false` in Firestore) + Firebase password-reset email handles lifecycle changes on the Spark free tier without requiring Cloud Functions.

### 5.4 Security Rules Summary (`firestore.rules`)
- All collections require `request.auth != null` and an active user document in `/users/$(request.auth.uid)`.
- Helper functions check `user.role` and `trackId in user.trackIds`:
  - `high_board`: full read/write across all collections (including `users` management and `'general'` sessions).
  - `lead` / `co_lead`: create/update/delete `tasks`, `announcements`, `sessions`, `feedback` for their `trackIds`; read `progress` and track `users` (`member` & staff) in their `trackIds`.
  - `core_team`: create `tasks`, `announcements`, and `sessions` in their `trackIds`; update/delete **only items they authored** (`authorId`/`createdBy == request.auth.uid`); **zero read/write access to `feedback`**.
  - `member`: read `tracks`, `tasks`, `announcements`, and track/`'general'` `sessions`; read **only their own** `users/{uid}` profile; read/write `progress` only where `studentId == request.auth.uid` and `trackId in user.trackIds`; read **only their own** `feedback` where `studentId == request.auth.uid`.
  - `Best Members` fields (`bestMemberIds`, `showBestMembers`) on `tracks/{trackId}`: writable by `high_board` and that track's `lead`/`co_lead`; readable only by `high_board`, `lead`, and `co_lead` (stored in a dedicated subcollection `tracks/{trackId}/private/bestMembers` so `member` and `core_team` never receive it via `tracks` reads).
  - Author fields (`createdBy`, `authorId`) must equal `request.auth.uid` on create.

---

## 6. Left to the Builder

- Exact Tailwind theme tokens, GDG Zagazig branding/logos (`assets/gdg-logo.png`), and responsive layout details.
- Demo Mode seed dataset covering sample High Board, Track Leads, Core Team, and Members across multiple tracks.
- GitHub Actions workflow (`.github/workflows/deploy.yml`) for automatic deployment to GitHub Pages.
