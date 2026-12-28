# MyInternLog — Industrial Training Logbook & Dossier System

A personal web application built to manage my daily industrial training logbook during my internship at **Perodua HQ Rawang (Innovation & Digital Excellence / I-Dex)**, September 2026 – March 2027, for **Universiti Utara Malaysia (UUM)**.

**Live App:** [https://myinternlog-uum.web.app](https://myinternlog-uum.web.app)

---

## Why I Built This

University industrial training requires structured daily logbook documentation—activities, issues, solutions, knowledge gained, outcomes, and reflection—formatted cleanly to fit **1 A4 page per day** for supervisor and academic review. Formatting Word documents manually every evening is repetitive and slows down actual learning.

MyInternLog solves this end-to-end:
1. Jot down rough daily bullet points on desktop or mobile (auto-saved as you type)
2. Expand notes into formal, multi-sentence academic paragraphs with Google Gemini AI (strictly grounded in what was actually done)
3. Track attendance across placement weeks and spot unlogged workdays immediately
4. Export individual entries or compile an entire **Week, Month, Date Range, or Full Placement** into matching **Word (`.docx`)** and **PDF (`.pdf`)** dossiers—complete with a university cover page and strict 1-page-per-entry pagination

---

## How I Utilized AI (Google Antigravity) to Build This App

This project was built through **AI-assisted engineering** using [Google Antigravity](https://deepmind.google/) as my pair-programming and architecture partner. Rather than generating a one-shot template, I directed the product iteratively from Day 1:

- **Product & Workflow Design**: I defined the real internship constraints—UUM's 1-page A4 format, zero-cost hosting on Firebase's free Spark plan, offline/mobile commute usage, and multi-scope monthly/weekly dossier compilation.
- **Iterative Feature Engineering**: Across multiple weeks of real usage, I identified pain points (losing unsaved inputs when switching tabs, short AI outputs, needing matching PDF and Word layouts) and worked with Antigravity to architect dual-layer autosave, expanded academic prompt engineering, and a 1-to-1 mirrored `jsPDF` exporter.
- **UI/UX Critique & Refinement**: I pushed the interface beyond generic AI templates into a cohesive **Archival Paper & Oxford Ink** editorial design (`Newsreader` display serif, `Plus Jakarta Sans`, `JetBrains Mono`, warm alabaster canvas, deep Oxford sidebar, and clean A4 print sheets).
- **Security & Verification**: I ran security audits on API key storage and HTTP headers, tested every flow on real desktop and mobile devices, and maintained a 37-test automated Vitest suite before every deployment.

---

## Key Features

- **Editorial Responsive UI**: Works on desktop and mobile (installable PWA) with an Archival Paper & Oxford Ink layout
- **Attendance & Log Status Calendar**: Month and Week views with unlogged workday detection, quick-fill chips, and streak tracking
- **Dual-Layer Draft Autosave**: Preserves typed inputs instantly in `localStorage` across tab switches, route changes, and browser restarts, with background cloud draft sync
- **AI Writing Assistant (Google Gemini)**: Converts short bullet points into detailed academic paragraphs (`Detailed & Long` or `Concise` modes) with strict anti-hallucination rules
- **Matching Word (`.docx`) & PDF (`.pdf`) Export**:
  - Single-entry 1-page A4 export with live page-fit occupancy meter
  - Multi-scope **Compile Dossier** modal (`One Month`, `One Week`, `All Months`, `Date Range`) with optional University Cover Page, `Page X of Y` footers, and strict 1-page-per-entry pagination
  - Export as **PDF**, **Word**, or **Both Files** with identical A4 layout
- **Evidence Photo Attachments**: Auto-compressed camera/gallery uploads with per-photo export toggles and lightbox preview
- **Private Cloud Sync & Backups**: Firebase Auth + Cloud Firestore per-user isolation, plus CSV/JSON full archive export
- **Automated CI/CD & Testing**: 37 automated Vitest tests + GitHub Actions auto-deploy to Firebase Hosting

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4 |
| **Typography & Icons** | Newsreader, Plus Jakarta Sans, JetBrains Mono, Lucide React |
| **Word & PDF Export** | `docx` (`.docx`) + `jspdf` (vector `.pdf` mirroring Word layout) |
| **AI Generation** | Google Gemini API (direct client `fetch`, user's own free API key) |
| **Auth & Database** | Firebase Authentication + Cloud Firestore |
| **Hosting & CI/CD** | Firebase Hosting (free Spark plan) + GitHub Actions |
| **Testing** | Vitest + Testing Library + JSDOM (37 tests) |

---

## Getting Started (Local Development)

**Prerequisites:** Node.js v20+, npm

```bash
# 1. Clone the repository
git clone https://github.com/dwilhidayat/myinternlog.git
cd myinternlog

# 2. Install dependencies
npm install

# 3. Configure Firebase environment variables
cp .env.example .env
# Fill in your VITE_FIREBASE_* values inside .env

# 4. Run locally
npm run dev
```

### Verification Commands

```bash
npm test -- --run   # Run all 37 automated tests
npm run lint        # Run oxlint
npm run build       # TypeScript check + production Vite build
```
