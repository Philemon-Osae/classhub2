# ClassHub — GCTU BWAD Student Resource & Study Hub

A calm, offline-ready Progressive Web App (PWA) built for **BSc Web Application Development (BWAD)** students at **Ghana Communication Technology University (GCTU)**.

ClassHub brings course materials, past examination questions, pinned announcements, room-aware timetables, student requests, a Focus Timer, and an AI Study Lab into one organized workspace — with zero heavy frontend frameworks and instant local preview for first-time visitors.

---

## What's New & Key Features

- **Editorial Daylight & Study-Night Themes** — Handcrafted Vanilla CSS design system (replacing the Tailwind Play CDN) with crisp light and dark modes saved to `localStorage`.
- **Smart Home Overview** — Live academic calendar progress bar, next teaching day spotlight with automatic week-specific rooms, upcoming assignment countdowns, quick-action tiles, and latest uploads.
- **Interactive Courses Explorer** — Card grid for all 7 GCTU BWAD Level 100 Morning courses with per-course studied progress bars, drill-down views grouped by week, type filter pills, and one-click *Ask AI about this course*.
- **Room-Aware Timetable (Weeks 1–10)** — Interactive week switcher highlighting alternate-week room rotations (for `MATH 127`, `CICS 111`, `CIIS 115`, `MATH 123`, and `CIMP 235`).
- **AI Study Lab & Focus Timer** — Connected to `/api/study-assistant` with three modes (**Explain Topic**, **Summarize Notes**, **Practice Quiz**), course context, quick GCTU starter prompts, safe Markdown rendering, one-click copy, offline Q&A history, and a built-in 25/5 Pomodoro Focus Timer.
- **Past Questions Vault** — Filterable archive by course with personal *Studied* and *Saved* tracking persisted locally.
- **Announcements & Unread Badges** — Pinned notice styling, unread count badge in the navigation bar, and WhatsApp sharing.
- **Student Requests & Rep Upload Centre** — Dedicated Upload Centre tab for authorised course reps (file uploads up to 25 MB or Google Drive links, optional deadlines, and instant WhatsApp share drafts).
- **Read-Only Live Preview Mode** — Anyone can click **Explore live preview** on the sign-in screen to test the entire experience using sample GCTU BWAD materials without needing an account.
- **Offline-Ready PWA** — Real generated `192×192` and `512×512` app icons and a hardened service worker (`sw.js`) that never caches Auth/API/REST calls while caching static assets and opened PDFs for offline reading.

## Application Modules

| Module | Description |
| :--- | :--- |
| **Home** | Greeting, semester progress, next class rooms, deadlines, latest uploads |
| **Courses** | All 7 courses with week-grouped materials, filters, and studied progress |
| **Past Questions** | Exam revision vault filterable by course |
| **Timetable** | Weekly Mon–Fri grid with interactive Week 1–10 room rotation tracker |
| **AI Study** | Explain / Summarize / Quiz tutor, saved notes history, and 25/5 Focus Timer |
| **Announcements** | Pinned academic notices with unread badge and WhatsApp share |
| **Requests** | Submit and view missing slide or past-question requests |
| **Upload Centre** | Authorised course rep uploader (visible to `role = "rep"`) |

## Technology Stack

- **Frontend**: HTML5, Vanilla CSS (custom design tokens, light/dark themes), ES Modules JavaScript
- **Icons & Visuals**: Generated PWA PNG icons (`icons/`) and optimized hero artwork (`assets/`)
- **Backend & Auth**: Supabase Auth, PostgreSQL with Row Level Security (RLS), Supabase Storage
- **AI Serverless Endpoint**: Vercel Node.js function (`api/study-assistant.js`) using the `openai` SDK (configured for Oxion AI) with Supabase JWT verification
- **PWA**: Web App Manifest (`manifest.json`) + Service Worker (`sw.js`)

## Local Development & Verification

1. **Install dependencies** (for the serverless AI endpoint):
   ```bash
   npm install
   ```
2. **Serve the static frontend locally**:
   ```bash
   python3 -m http.server 4173 --bind 127.0.0.1
   ```
   Open `http://127.0.0.1:4173` and click **Explore live preview** to browse sample data immediately, or sign in with a configured GCTU index number.
3. **Run syntax checks**:
   ```bash
   npm run check
   ```

## Environment Variables (Vercel / AI Endpoint)

Configure these in your deployment environment (never commit secrets or expose service-role keys in frontend code):

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `OPENAI_API_KEY` | Yes | API key for the Oxion AI / OpenAI-compatible provider |
| `SUPABASE_ANON_KEY` | Yes | Supabase anon/publishable key used to verify student JWT tokens |
| `OPENAI_BASE_URL` | Optional | Defaults to `https://www.oxionai.com/v1` |
| `OPENAI_MODEL` | Optional | Defaults to `gemma-2-2b` |
| `SUPABASE_URL` | Optional | Defaults to the project Supabase URL |

## Live Application

- **ClassHub**: https://classhub2.vercel.app

## Security Notes

- Frontend event handling uses delegated `data-action` listeners instead of string-interpolated inline `onclick` handlers.
- AI responses are escaped before safe Markdown rendering, preventing XSS from untrusted text.
- URLs are validated to `http:` / `https:` before opening or embedding.
- Supabase Auth JWT tokens are verified server-side on every `/api/study-assistant` request.
- Preview Mode operates purely in memory / `localStorage` and never writes to Supabase.

## Developer

**Philemon Osae-Hienno Kodua**
BSc Web Application Development Student, Ghana Communication Technology University (GCTU)

---

*ClassHub — WhatsApp for chat. ClassHub for finding.*
   <!-- redeploy as owner -->