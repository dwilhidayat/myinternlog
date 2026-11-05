# MyInternLog — AI-Powered Internship Logbook

A personal web app I built to manage my internship logbook during my industrial training at **Perodua HQ Rawang (I-Dex department)**, September 2026 – March 2027 as part of my studies at **Universiti Utara Malaysia (UUM)**.

> 🤖 **Vibe-coded with AI assistance** — This project was built with the help of [Google Antigravity](https://deepmind.google/), an AI pair-programming tool. I came up with the idea, defined what I needed, tested everything on real devices, debugged issues, and drove all the product decisions. The AI helped me write and fix the code. That's the honest story — and I think that's a skill worth showing.

**Live demo:** [https://myinternlog-uum.web.app](https://myinternlog-uum.web.app)

---

## Why I Built This

My university requires interns to submit a daily logbook. The format is strict — activities, issues, solutions, reflections — and it has to fit on exactly one A4 page per day in a Word document. Writing it manually every day is tedious and takes time away from actually learning.

So I built a tool that:
1. Lets me jot down rough bullet points after work
2. Uses Google Gemini AI to turn them into properly written formal English
3. Exports everything as a perfectly formatted one-page `.docx` file

It works on my phone too, so I can fill it in on the commute home.

---

## Features

- **Mobile-first UI** — works on phone and desktop with a clean, simple layout
- **Daily entry form** with 6 sections (Activities, Issues, Solutions, Knowledge Gained, Outcomes, Reflection)
- **AI writing assistant** powered by Google Gemini — turns bullet points into proper sentences; never invents things I didn't write
- **Photo upload** — compress and attach photos directly from camera or gallery
- **One-page Word export** — auto-fits content to exactly one A4 portrait page as a `.docx`
- **Firebase sync** — entries saved to cloud, accessible from any device
- **Multi-user support** — each person registers their own account and uses their own free Gemini API key
- **PWA** — installable on Android home screen like a native app
- **CSV / JSON bulk export** for backups
- **26 automated tests** with Vitest

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS v4 |
| Icons & Toasts | Lucide React, React Hot Toast |
| Word Export | `docx` npm library (pure JS, no Python) |
| AI | Google Gemini API — direct browser `fetch`, free tier |
| Auth & Database | Firebase Authentication + Cloud Firestore |
| Image Storage | Canvas compression → base64 data URL in Firestore |
| Hosting | Firebase Hosting (free Spark plan) |
| Testing | Vitest + JSDOM |

**Everything runs on free tiers. No credit card. No paid services.**

---

## How the AI Integration Works

Each user gets their own free Gemini API key from [Google AI Studio](https://aistudio.google.com/) and enters it once in the app Settings. The key is stored in their own private Firestore document and syncs across devices automatically.

When they click "Generate with AI", the app sends a direct `fetch` request from the browser to the Gemini API — no backend server needed. The prompt is carefully designed so the AI **only expands on what the user wrote** — it cannot invent activities, meetings, or outcomes that weren't mentioned.

---

## Getting Started (Local Development)

**Prerequisites:** Node.js v18+, npm

```bash
# 1. Clone the repo
git clone https://github.com/<your-username>/myinternlog.git
cd myinternlog

# 2. Install dependencies
npm install --legacy-peer-deps

# 3. Set up Firebase config
cp .env.example .env
# Edit .env and fill in your Firebase project values

# 4. Start dev server
npm run dev
# Open http://localhost:5173
```

### Firebase Setup (for cloud sync)
1. Create a free project at [Firebase Console](https://console.firebase.google.com/)
2. Enable **Authentication** (Email/Password) and **Firestore**
3. Copy your web app config values into `.env`
4. Deploy Firestore rules: `npx -y firebase-tools deploy --only firestore:rules`

### Gemini API Key (for AI features)
1. Go to [Google AI Studio](https://aistudio.google.com/)
2. Click **Create API key** → copy it
3. Open the app → **Settings** → paste the key → **Test Key Connection**

---

## Deployment

```bash
npm run build
npx -y firebase-tools deploy --only hosting
```

Live on `https://<your-project-id>.web.app` within seconds.

---

## Running Tests

```bash
npm test
```

26 tests covering: entry CRUD, AI generation, Word export, Firestore rules, mobile/desktop layout, error handling.

---

## Free Tier Limits

| Service | Free Quota |
|---|---|
| Firebase Hosting | 10 GB storage, 360 MB/day transfer |
| Cloud Firestore | 50K reads/day, 20K writes/day, 1 GB |
| Firebase Auth | Unlimited accounts |
| Gemini API | 1,500 requests/day, 15 RPM |

---

## Honest Reflection

I'm a CS student, not a professional developer. Before this project I had only done basic web stuff in class. I used an AI coding assistant to help me build something that was well beyond what I could have written alone in the time I had.

What I actually did:
- Defined the whole product from scratch based on a real problem I had
- Made every UX decision (layout, mobile flow, what fields to include)
- Tested it repeatedly on my real phone and laptop
- Debugged real production issues (API errors, Firestore timeouts, mobile photo upload)
- Learned a lot about React, Firebase, TypeScript, and how APIs work along the way

I think knowing how to work *with* AI tools is a real and valuable skill. This project is proof I can ship something useful.

---

## License

MIT — feel free to use or adapt this for your own internship logbook needs.
