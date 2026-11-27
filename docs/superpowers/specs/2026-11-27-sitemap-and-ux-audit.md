# GDGoC Zagazig Hub (S5) — Site Map, User Flows & UX Audit

## 1. Site Map & Role-Based Flows

```mermaid
flowchart TD
  Landing["Login Page (Static S5 GDG Theme + Settings)"] -->|"Browse as Guest"| Guest["Guest View: About + 17 Tracks + Board + Socials"]
  Landing -->|"Sign In (Provisioned Only)"| Auth{"Role Router"}

  Auth -->|"high_board (Chapter / HR / Tech / Mgr Lead)"| HB["High Board Full Dashboard"]
  HB --> HB_Tabs["Sessions (First) | High Board Overview"]
  HB_Tabs --> HB_Feat["Live Role Counts + Live Sessions Now | 17-Track Switcher | Add/Approve Users (Checkboxes) | Warning/Firing/New-Position Emails | CSV Export | Audit Log | Support Tickets | Session Evaluations (3-Criteria)"]

  Auth -->|"lead / co_lead"| Lead["Track Lead / Co-Lead Dashboard"]
  Lead --> L_Tabs["Sessions (First) | Track Workspace"]
  L_Tabs --> L_Feat["Tasks + Review Submissions + Image Upload | Best Members (Max 5, Toggleable) | Feedback CRUD | Core Team Checkboxes (Lead) | Announcements (Hidden if Empty) | Floating Help"]

  Auth -->|"core_team"| Core["Core Team Focused Dashboard"]
  Core --> C_Tabs["Sessions (First) | Track Workspace"]
  C_Tabs --> C_Feat["Post Tasks (with Image) + Announcements + Sessions (Target: Members) | Edit/Delete Own Items Only | Zero Feedback/Best Members Access | Floating Help"]

  Auth -->|"member"| Mem["Member / Student View"]
  Mem --> M_Tabs["Sessions (First) | My Track"]
  M_Tabs --> M_Feat["My Tasks + 24h/3h Deadline Warnings | Safe Link & File Shield Submission | Status Toggle (To do/In progress/Done) | My Personal Feedback | Post-Session 3-Star Eval | Floating Help"]
```

---

## 2. Screen & Feature Matrix by Role

| Screen / Feature | Guest | Member | Core Team | Co-Lead | Lead | High Board (Chapter / HR) |
|---|---|---|---|---|---|---|
| **Login + Settings (AR/EN, Light/Dark, Update Creds, Sign Out)** | Settings only | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Guest Showcase (About, 17 Tracks, Board, Socials)** | ✅ | — | — | — | — | — |
| **Sessions Tab (First Tab) + Google Meet Links** | — | Read (targeted) | Create (for Members) | Create (Core/Mem) | Create (Core/Mem) | Create (Any Track/Role) + Live Now |
| **Post-Session 3-Criteria Evaluation (Content, Instructor, Interaction)** | — | Submit | Submit | Submit | Submit | Read All Evaluations |
| **Tasks + Image Attachment + Deadline Warnings (24h/3h)** | — | View + Submit | Create / Own Edit | Full Track CRUD | Full Track CRUD | All 17 Tracks CRUD |
| **Review Submissions Drawer** | — | — | — | ✅ | ✅ | ✅ |
| **Announcements (Auto-Hidden When Empty)** | — | Read | Create / Own Edit | Full Track CRUD | Full Track CRUD | All 17 Tracks CRUD |
| **Member Feedback** | — | Own Only | ❌ Hidden | Track CRUD | Track CRUD | All Tracks CRUD |
| **Best Members (Max 5, Optional Toggle)** | — | ❌ Hidden | ❌ Hidden | View & Edit | View & Edit | View & Edit All |
| **Account Approvals (Checkboxes)** | — | — | — | — | Core & Members | All (except Chapter Lead) |
| **Add User / CSV Export / Email Templates / Audit Log** | — | — | — | — | — | ✅ |
| **Floating Help / Support Tickets** | — | Submit & View Own | Submit & View Own | Submit & View Own | Submit & View Own | Resolve & Lock (`Done`) |

---

## 3. UX Audit (Current State & Recommendations)

1. **Strengths:**
   - Clean, distraction-free Login Page with circular GDG logo, static S5 branding, and top-end Settings menu (`Sign Out` tucked cleanly at the bottom).
   - `Sessions` placed first, `Tasks` second, and `Announcements` hidden when empty—reducing visual clutter.
   - Zero cross-track or cross-role leakage enforced in both UI and `firestore.rules`.
2. **Small UX Improvements Worth Polishing Next:**
   - **Toast Feedback on Actions:** Add a brief confirmation toast when a user saves task status, submits a support ticket, or approves a member checkbox so actions feel instantaneous.
   - **Live Firestore `Audit Log` & `Update Credentials`:** Currently `updateOwnCredentials` logs to `demoBackend`; wiring `updatePassword` (Firebase Auth) + `auditLogs` Firestore collection makes it work identically in live mode too.
   - **Mobile Bottom/Wrap Tabs:** On narrow phones, the 17-track switcher in `HighBoardDashboard` can use a compact horizontal scroll strip (`overflow-x-auto flex-nowrap`) instead of wrapping into 4 rows.
