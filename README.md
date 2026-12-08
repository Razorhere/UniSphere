# Unisphere — Your Campus. Connected.

**Unisphere** is a full-stack, multi-university campus workspace and academic collaboration platform designed to bring students, faculty administrators, clubs, academics, study resources, and an authenticated AI campus assistant into one unified, real-time web application.

Built with **React**, **TypeScript**, **Tailwind CSS**, **Express.js**, **Firebase Authentication & Cloud Firestore**, and **Google Gemini AI**, Unisphere enforces strict per-university data isolation (pre-configured for **Bengal College of Engineering and Technology — BCET** and **NIT Durgapur**) alongside role-based governance for students, teachers/admins, and club student managers.

---

## Problem Statement & Motivation

College students and faculty often juggle disconnected tools—informal chat groups for notices, scattered drives for previous-year question papers (PYQs), spreadsheets for timetables, and unverified social networks to find project teammates. Existing tools also lack institutional boundaries, verified academic roles, and structured club management.

**Unisphere solves this by providing:**
- A **single real-time campus hub** for academics, schedules, resources, clubs, peer networking, messaging, and opportunities.
- **Strict per-university database isolation** so each institution operates in its own private data partition.
- **Role-based administration** distinguishing verified Students, Faculty/Campus Admins, Club Student Managers, and a Global Super-Admin.
- **Privacy-first peer communication** with directional connection requests and connection-gated direct messaging.

---

## Key Features

### 1. Multi-University Tenant Isolation
- Every university stores its data inside its own isolated Firestore hierarchy (`universities/{institutionId}/...`), separating BCET (`bcet`) and NIT Durgapur (`nitd`) across profiles, clubs, messages, connections, academics, resources, calendar events, opportunities, and admin rosters.
- Students select and lock their university during first-time onboarding, preventing cross-campus data access.
- The Global Super-Admin can switch between university workspaces via the header, Settings, and Admin Panel to oversee multiple campuses.

### 2. Authentication, Student Verification & Teacher/Admin Onboarding
- **Google Sign-In** backed by Firebase Authentication with verified-email enforcement.
- **Separate Student Sign-In and Teacher / Admin Portal** entry paths.
- **Teacher / Admin Onboarding Workflow**: Teachers submit an onboarding application (university, full name, department, designation, employee ID) and monitor live approval status. Existing admins of that same university—as well as the Global Super-Admin—can approve or decline applications and manage or revoke campus admin privileges in the **Admin Panel**.
- **Student Campus ID Verification**: Students submit campus verification requests during onboarding or from their profile, which campus admins review and approve to grant verified badges.

### 3. Campus Network & Directional Peer Connections
- Browse and filter campus peers (Students, Faculty, Alumni) by department, year, role, and skills in **Cards** or **List** views.
- **Directional Connection Workflow**:
  - Senders see **Pending** with a confirmation step before withdrawing a request.
  - Recipients see explicit **Accept** and **Decline** controls, with incoming requests prioritized at the top of the Network and Dashboard suggestions.
  - Clicking **Connected** opens a **Disconnect Confirmation Modal** to prevent accidental unconnects.

### 4. Connection-Gated Direct Messaging & 1:1 Calls
- Real-time 1:1 direct messaging backed by Firestore subcollections.
- **Strict Connection Gate**: Users can only start conversations or send direct messages to mutually connected peers (enforced both in the UI and server-side in Firestore security rules).
- The New Chat dialog separates **Connected peers** (ready to message) from unconnected members (**Connect first to message** with inline connection actions).
- Includes a 1:1 call interface gated behind active connections.

### 5. Clubs, Official Announcements & Sub-Group Chats
- Browse campus technical societies and student clubs, view descriptions and leadership, and join atomically with synchronized member counts.
- **Official Club Announcements**: Each club features a live announcements feed where **only the club's Student Manager and same-university Campus Admins** can publish or delete posts, while regular club members view announcements in read-only mode.
- **Club Sub-Groups**: Managers and admins can create focused sub-groups (e.g., DSA & Interview Prep, Hardware Track) with live group messaging for members.

### 6. Academics, Timetable, Assignments & Personal Checklist
- **Subjects Catalog**: View semester courses, instructors, credits, and quick links to course resources.
- **Live Timetable**: Track daily class schedules and room locations.
- **Assignments & Task Progress**: Monitor upcoming course deadlines alongside a personal, private task checklist synced to each user's account.

### 7. Campus Calendar
- Interactive weekly/day-wise calendar merging **admin-published campus events** (classes, deadlines, club events) with **personal student events** that users can create, edit, and delete.

### 8. Resource Library & PYQs (Moderated)
- Searchable repository of **PYQs**, **Notes**, **Lab Manuals**, **Practice Tests**, and **Project References** filtered by academic year and type.
- Students can upload new study resources into a **Pending Review** moderation queue; campus admins can approve, reject, or publish official resources directly.

### 9. Opportunities Board
- Discover and publish campus **Hackathons**, **Internships**, **Workshops**, and **Projects**, complete with requirements and personal bookmarking/saving.

### 10. Unisphere AI Campus Assistant
- Integrated AI chat assistant powered by **Google Gemini** (`@google/genai`) through an authenticated Express backend route (`/api/ai/chat`).
- Helps students find study guidance, summarize academic concepts, and navigate directly to relevant Unisphere sections with contextual source links.

### 11. Profiles, Notifications & Workspace Settings
- Rich student and faculty profiles featuring bio, department metadata, skills, club memberships, and showcase projects.
- Real-time notification feed for approvals, verification updates, and workspace milestones.
- Personal workspace settings supporting Light / Dark / System themes, directory preferences, and account details.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS 4, Lucide Icons, Material Symbols, Motion |
| **Backend Server** | Node.js, Express.js (`server.ts`), `tsx` |
| **Database & Auth** | Firebase Authentication (Google Sign-In), Cloud Firestore (real-time `onSnapshot` listeners), Firebase Admin SDK |
| **AI Integration** | Google Gemini API (`@google/genai`) via authenticated server-side proxy |
| **Security & Tooling** | Firestore Security Rules, `@firebase/eslint-plugin-security-rules`, TypeScript (`tsc --noEmit`) |

---

## Database Architecture (Cloud Firestore)

Unisphere separates **private user settings/PII** from **university-isolated campus workspaces**:

```text
users/{uid}/
├── private/account              # Private settings, email, institutionId, institutionLocked, accountType, savedOpportunityIds
├── tasks/{taskId}               # Owner-only personal checklist tasks
└── notifications/{notifId}      # Owner-only notification inbox

universities/{institutionId}/    # Strictly isolated per university ("bcet" | "nitd")
├── admins/{uid}                 # Approved teachers / campus administrators
├── adminRequests/{uid}          # Teacher / admin onboarding applications (pending / approved / rejected)
├── system/bootstrap             # One-time example seed sentinel
├── profiles/{uid}               # Campus member profiles (Student / Faculty / Alumni)
├── verifications/{id}           # Student campus ID verification requests
├── subjects/{id}                # Semester subjects
├── timetableSlots/{id}          # Daily class timetable slots
├── assignments/{id}             # Course assignments
├── announcements/{id}           # Campus-wide announcements
├── calendarEvents/{id}          # Campus & personal calendar events
├── resources/{id}               # Moderated study notes, PYQs, lab manuals
├── opportunities/{id}           # Internships, hackathons, workshops, projects
├── connections/{minUid__maxUid} # Deterministic directional peer connections (fromUid, toUid, status)
├── conversations/{convId}/      # Connection-gated 1:1 conversations
│   └── messages/{msgId}         # Direct messages
└── clubs/{clubId}/              # Campus clubs
    ├── members/{uid}            # Club membership roster (member | manager)
    ├── announcements/{annId}    # Official club announcements (Student Manager & Admin write; members read-only)
    └── subgroups/{groupId}/     # Club discussion channels
        └── messages/{msgId}     # Live sub-group messages
```

---

## Security & Privacy Highlights

- **Default-Deny Firestore Rules**: Every undefined path is denied by default; every collection validates exact field keys, types, string lengths, array bounds, and server timestamps.
- **Strict Tenant Isolation**: `belongsToUniversity()` ensures students and admins of one university cannot read, write, notify, or apply across another university's data tree.
- **Role & Verification Integrity**: Students cannot self-promote to `Faculty`, self-verify their profiles, approve their own admin requests, or post in official club announcement feeds unless assigned as Student Manager.
- **Server-Side AI Auth & Rate Limiting**: `POST /api/ai/chat` verifies a Firebase ID token (`Authorization: Bearer <token>`) using Firebase Admin Auth, requires a verified email, enforces bounded per-UID rate limiting, caps request bodies at `64kb`, and keeps `GEMINI_API_KEY` strictly on the server.
- **Safe URL & Content Handling**: Avatar and image URLs are validated strictly to `https://` across Firestore rules, database writes, and the `Avatar` renderer; all user text is rendered safely via React text bindings without raw HTML injection.
- **HTTP Hardening**: Express disables `x-powered-by`, handles malformed JSON without leaking stack traces, and sets `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.

---

## Project Structure

```text
├── server.ts                        # Express server, Firebase ID token auth, rate limiter, Gemini AI proxy, SPA serving
├── firestore.rules                  # Hardened per-university Firestore security rules
├── firebase-blueprint.json          # Schema blueprint for all Firestore entities and collections
├── firebase-applet-config.json      # Public Firebase Web SDK configuration
├── scripts/
│   └── purge-user.mjs               # Firebase Admin CLI utility to erase a user and all associated records
├── src/
│   ├── App.tsx                      # Root workspace router, tenant lifecycle, live Firestore subscriptions
│   ├── main.tsx                     # Application entry point wrapped with AuthProvider & ErrorBoundary
│   ├── data/
│   │   └── campusData.ts            # TypeScript models and institution definitions (BCET & NIT Durgapur)
│   ├── lib/
│   │   ├── firebase.ts              # Firebase Web SDK initialization & connectivity check
│   │   ├── authContext.tsx          # Google Sign-In state & Super-Admin detection
│   │   ├── campusFirestore.ts       # University-scoped real-time subscriptions & role-protected CRUD helpers
│   │   └── firestoreError.ts        # Structured Firestore error reporting
│   └── components/
│       ├── SignInView.tsx           # Student Sign-In & Teacher / Admin Portal landing page
│       ├── OnboardingView.tsx       # First-time campus selection, lock, and profile setup
│       ├── AdminLoginView.tsx       # Teacher / Admin Portal & onboarding application form
│       ├── AdminPanelView.tsx       # Campus moderation, teacher approvals, academics & club management
│       ├── AppShell.tsx             # Responsive sidebar, top navigation, search, and Super-Admin switcher
│       ├── DashboardView.tsx        # Personalized campus overview, timetable, announcements, peer suggestions
│       ├── CampusNetworkView.tsx    # Peer directory with directional connection controls
│       ├── ConnectionActionControls.tsx # Reusable Connect / Pending / Accept-Decline / Disconnect modal controls
│       ├── MessagesView.tsx         # Connection-gated real-time 1:1 messaging
│       ├── OneToOneCallView.tsx     # 1:1 call interface for connected peers
│       ├── ClubsView.tsx            # Campus clubs directory
│       ├── ClubDetailView.tsx       # Club overview, Manager/Admin announcements feed, and sub-group chat
│       ├── AcademicsView.tsx        # Courses, timetable, and assignments
│       ├── TaskProgressView.tsx     # Assignment breakdown & personal checklist
│       ├── CalendarView.tsx         # Campus and personal calendar
│       ├── ResourcesView.tsx        # Moderated study notes & PYQ library
│       ├── OpportunitiesView.tsx    # Campus opportunities board
│       ├── UnisphereAIView.tsx      # Authenticated Gemini AI campus assistant
│       ├── MemberProfileView.tsx    # Peer profile view with gated messaging
│       ├── MyProfileView.tsx        # Editable personal profile
│       ├── NotificationsView.tsx    # Real-time notification center
│       ├── SettingsView.tsx         # Theme, campus lock status, and privacy controls
│       ├── Avatar.tsx               # HTTPS-validated avatar renderer with initials fallback
│       ├── Modals.tsx               # Reusable creation/edit/detail dialogs
│       └── ErrorBoundary.tsx        # Graceful runtime error boundary
└── package.json                     # Dependencies and npm scripts
```

---

## Getting Started

### Prerequisites
- **Node.js** 20+ (or **Bun** 1.2+)
- A **Firebase** project with **Google Authentication** and **Cloud Firestore** enabled
- A **Google Gemini API Key** for Unisphere AI

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your server-side secrets:
```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="your_gemini_api_key"
APP_URL="http://localhost:3000"
```

> **Note:** `GEMINI_API_KEY` is read exclusively by `server.ts` on the server and is never exposed to browser clients.

### 3. Run in Development Mode
```bash
npm run dev
```
The Express + Vite development server starts on **http://localhost:3000**.

### 4. Type-Check, Lint Rules & Build for Production
```bash
# TypeScript type-checking
npm run lint

# Validate Firestore security rules
npx eslint firestore.rules

# Production build
npm run build

# Start production server
NODE_ENV=production npm start
```

---

## Admin Maintenance Utility (Complete User Purge)

For administrative cleanup or right-to-be-forgotten requests, `scripts/purge-user.mjs` uses the Firebase Admin SDK to completely erase a user's Firebase Auth account and all Firestore documents across private storage and every university space:

```bash
# Preview everything that will be deleted (no changes made)
npm run purge-user -- student@example.com --dry-run

# Permanently erase a user by email or Firebase UID
npm run purge-user -- student@example.com

# Erase a teacher/admin while keeping shared campus courses/assignments intact
npm run purge-user -- teacher@example.com --keep-academics
```

*(Requires Google Cloud Shell authentication or `GOOGLE_APPLICATION_CREDENTIALS` pointing to an authorized service account.)*

---

## Future Enhancements

- **Self-Service University Onboarding**: Allow new colleges to register and provision isolated campus workspaces dynamically.
- **Direct File Uploads**: Integrate Firebase Cloud Storage for uploading PDFs, PYQs, and campus ID cards directly.
- **WebRTC Signaling**: Upgrade the 1:1 call interface with full real-time WebRTC peer audio/video streaming.
- **Push Notifications & Email Digests**: Notify students of assignment deadlines, connection requests, and official club announcements in real time.

---

## License

Developed as an academic software engineering project for campus community management and collaboration.
