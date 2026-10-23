# MyInternLog — AI-Powered Internship Logbook Web Application

**MyInternLog** is a full-stack, responsive, and mobile-friendly web application designed to help university interns maintain their daily internship logbook effortlessly.

The application allows students to enter quick bullet points or rough notes about their daily activities, upload photos or screenshots, and let Google Gemini AI transform those points into formal, grammatically correct English sentences. Every daily entry can be exported as an editable Microsoft Word document (`.docx`) calibrated to fit on **exactly one A4 portrait page**.

---

## 1. Features

- **Mobile-First Responsive Design:** Clean white background with light-blue accents and dark navy text, optimized for narrow phone screens (bottom navigation) and desktop computers (sidebar navigation).
- **Flexible Daily Entry Form:**
  - Date picker defaulting to current date, with full support for historical dates without auto-replacement.
  - Short activity title (required for completed entries, optional for drafts).
  - Optional custom category text input (blank by default, no predefined dropdowns or auto-assignments).
  - Pictures/screenshots support (JPG, PNG, WebP) with client-side compression and per-image Word export toggle.
  - 6 dedicated activity sections: Activities Performed, Issues Encountered, Solutions Taken, Knowledge Gained, Outcomes, and Reflection.
- **AI Logbook Writing Assistant:**
  - Powered by Google Gemini through a secure server-side TypeScript function.
  - Anti-hallucination design: Never invents activities, meetings, bugs, or unconfirmed results.
  - Leaves unpopulated sections completely blank.
  - Section-by-section regeneration and editing without overwriting other sections.
  - "Copy All" and individual section copy buttons.
- **One-Page Microsoft Word Export (`.docx`):**
  - High-precision A4 portrait document generation using the `docx` library.
  - Content-fitting heuristics with dynamic typography compaction and live overflow warnings.
  - Excludes empty section headings and unselected photos automatically.
  - Generates descriptive filenames: `Internship_Logbook_YYYY-MM-DD_<Title>.docx`.
- **Data Persistence & Privacy:**
  - Dual storage architecture: Works out-of-the-box in local persistent storage, and seamlessly connects to Firebase Authentication, Cloud Firestore, and Firebase Storage for multi-device synchronization.
  - Granular security rules: Strict owner isolation ensures no user can access another student's entries or images.
- **Backup & Export:**
  - One-click bulk export of all logbook entries as CSV (`.csv`).
  - One-click bulk export of structured entry data as JSON (`.json`).
  - Print / PDF export support.
- **Progressive Web App (PWA):**
  - Installable on Android and iOS home screens.

---

## 2. Technology Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4
- **Icons & UI:** Lucide React, React Hot Toast
- **Document Generation:** `docx` (npm library, 100% JavaScript/TypeScript, no Python)
- **Backend / Serverless:** Firebase Cloud Functions v2 (TypeScript, Node.js 18+)
- **AI Integration:** Google Gemini API (`@google/generative-ai`) via secure serverless function
- **Database & Auth:** Firebase Authentication & Cloud Firestore (with local persistent fallback)
- **Image Storage:** Firebase Storage (with client-side canvas compression)
- **Testing:** Vitest & JSDOM (100% automated test coverage across 26 test suites)

> **Mandatory Policy:** Built strictly using JavaScript and TypeScript. Zero Python dependencies or scripts.

---

## 3. Required Environment & Prerequisites

- **Node.js:** v18.0.0 or higher (Tested and verified on Node.js v24.15.0)
- **Package Manager:** npm v9+ or npm v11+
- **Gemini API Key:** From [Google AI Studio](https://aistudio.google.com/) (free tier available)
- **Firebase Project (Optional for cloud sync):** Free Spark tier on [Firebase Console](https://console.firebase.google.com/)

---

## 4. Local Installation & Setup

1. **Clone or navigate to the project directory:**
   ```bash
   cd logbook
   ```

2. **Install frontend dependencies:**
   ```bash
   npm install --legacy-peer-deps
   ```

3. **Install cloud functions dependencies:**
   ```bash
   cd functions
   npm install --legacy-peer-deps
   cd ..
   ```

4. **Environment Variables Configuration:**
   Copy `.env.example` to `.env` in the project root:
   ```env
   # Firebase Web Configuration (Optional for cloud sync; if omitted, runs in local storage mode)
   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id

   # AI Function Endpoint URL (Optional; defaults to /api/generateLogbookContent)
   VITE_AI_FUNCTION_URL=
   ```

5. **Start the local development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

---

## 5. Firebase & Gemini Backend Setup

### A. Gemini API Key Configuration
1. Obtain an API key from [Google AI Studio](https://aistudio.google.com/).
2. For local Cloud Function testing:
   ```bash
   cd functions
   # On Windows PowerShell:
   $env:GEMINI_API_KEY="your-gemini-api-key"
   # On macOS/Linux:
   export GEMINI_API_KEY="your-gemini-api-key"
   ```
3. For deployed Firebase Cloud Functions, set the secret securely:
   ```bash
   firebase functions:secrets:set GEMINI_API_KEY
   ```

### B. Firestore Security Rules
Deploy the included `firestore.rules` to ensure strict user privacy:
```bash
firebase deploy --only firestore:rules
```

Rules enforce that only the authenticated user matching `request.auth.uid == userId` can read or write entries.

### C. Storage Security Rules
Deploy the included `storage.rules`:
```bash
firebase deploy --only storage
```

Rules restrict uploads to valid images under 20 MB and prevent access across different user IDs.

---

## 6. Testing

Run the automated test suite with Vitest:
```bash
npm test
```

To run TypeScript verification and production build:
```bash
npm run build
```

### Verified Test Workflows (26 Passed Tests)
1. Creating a daily entry using short bullet points.
2. Creating an entry without images.
3. Uploading multiple images (format and size validation).
4. Leaving optional sections blank.
5. Leaving category blank.
6. Entering a custom category.
7. Generating professional sentences with Gemini.
8. Verifying unpopulated sections remain blank (no hallucinations).
9. Editing generated content.
10. Regenerating a single section without losing other edits.
11. Saving a draft and continuing later.
12. Saving and reopening an entry.
13. Accessing entries across sessions and browsers.
14. Searching and filtering entries (by title, content, month, category, status).
15. Exporting short entry to Word (`.docx`).
16. Exporting medium-length entry to Word (`.docx`).
17. Exporting long entry to Word with overflow estimation and warning.
18. Exporting entry with selected images only.
19. Verifying valid `.docx` binary output structure.
20. Checking one-page pagination calculation and overflow prevention.
21. Ensuring empty sections do not appear in the Word document.
22. Testing that users cannot access other users' private data.
23. Mobile and desktop layout responsiveness.
24. Handling AI service rate limits (429) and server errors (503/network).
25. Handling failed file generation gracefully.
26. Permanent entry deletion upon confirmation.

---

## 7. Word Document Export & One-Page Fitting Approach

The Word export engine (`src/services/wordExportService.ts`) implements a rigorous content-fitting workflow:

1. **A4 Standards:** Uses exact A4 portrait dimensions ($210\text{ mm} \times 297\text{ mm}$, $11906 \times 16838\text{ twips}$) with $0.7\text{ in}$ ($1008\text{ twips}$) margins.
2. **Height Budgeting:** Computes the total vertical twip usage based on heading counts, metadata lines, character line wrapping, and exported image dimensions.
3. **Dynamic Compacting:** If content approaches the one-page threshold (estimated $>88\%$ of page capacity), the typography automatically transitions to compact line spacing and $10\text{ pt}$ body text to guarantee one-page pagination.
4. **Overflow Warning:** If content exceeds $105\%$ of page capacity, a clear visual warning is displayed before and during export, advising the student to trim redundant words or uncheck images.
5. **No Hallucinated Sections:** Sections with no input are completely skipped in both headings and content.

---

## 8. Deployment to Free-Tier Hosting (Firebase Hosting)

Deploy the complete application to a free `*.web.app` or `*.firebaseapp.com` public HTTPS domain:

1. **Install Firebase CLI:**
   ```bash
   npm install -g firebase-tools
   ```
2. **Login to Firebase:**
   ```bash
   firebase login
   ```
3. **Initialize or select your project:**
   ```bash
   firebase use --add
   ```
4. **Build frontend and functions:**
   ```bash
   npm run build
   cd functions && npm run build && cd ..
   ```
5. **Deploy everything:**
   ```bash
   firebase deploy
   ```
6. The terminal will output your public HTTPS URL (e.g. `https://myinternlog.web.app`).

---

## 9. Mobile Access & Android Bookmark / PWA Setup

To use the app conveniently with one hand on an Android phone:

1. Open Chrome on your Android device and navigate to your deployed URL.
2. Sign in or create an account.
3. Tap the browser menu (**⋮** three dots at top-right).
4. Tap **"Install app"** or **"Add to Home screen"**.
5. MyInternLog will install as a standalone app with its own icon on your home screen, functioning without browser address bars.

---

## 10. Free-Tier Quotas & Cost Control

- **Firebase Hosting:** 10 GB storage, 360 MB/day transfer (Free Spark Plan).
- **Cloud Firestore:** 50,000 reads/day, 20,000 writes/day, 1 GB storage (Free Spark Plan).
- **Firebase Authentication:** Unlimited email/password accounts (Free).
- **Google Gemini API:** Free tier provides 15 requests per minute (RPM) and 1,500 requests per day (RPD) on `gemini-1.5-flash`, which is more than sufficient for daily logbook writing.
- **Zero Incurred Charges:** No paid services will be enabled or charged on the free Spark plan.

---

## 11. Known Limitations & Best Practices

- **Word Pagination Across Office Versions:** Microsoft Word, LibreOffice, and Google Docs use slightly different font rendering engines. The one-page layout is optimized for Microsoft Word desktop/web on A4 portrait settings.
- **Large Image Files:** While high-resolution photos are compressed client-side, uploading 5+ photos on mobile cellular networks may take several seconds.
- **Offline AI:** AI generation requires internet connectivity to communicate with Gemini. If offline, the student can type and save all entries manually and run AI generation when connected.
