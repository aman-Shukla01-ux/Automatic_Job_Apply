# Smart Job Apply

A full-stack automated job application system built with React, Node.js, Express, MongoDB, and Puppeteer.

---

## Project Structure

```
smart-job-apply/
├── client/          → React + Tailwind CSS frontend (Vite)
├── server/          → Node.js + Express backend
└── .env             → Environment variables (DO NOT commit to Git)
```

---

## Quick Setup

### 1. Prerequisites

- Node.js 18+ installed
- MongoDB running locally OR a free MongoDB Atlas cluster
- Git (optional)

### 2. Clone or unzip the project

```bash
cd smart-job-apply
```

### 3. Configure environment variables

Edit the `.env` file in the root:

```env
MONGO_URI=mongodb://localhost:27017/smartjobs
JWT_SECRET=your_super_secret_key_minimum_32_characters_long
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
PORT=5000
MAX_APPLY_PER_RUN=5
CRON_SCHEDULE=0 */6 * * *
```

### 4. Install & start the backend

```bash
cd server
npm install
npm run dev        # uses nodemon for hot-reload
```

Server starts at: http://localhost:5000

### 5. Install & start the frontend

Open a new terminal:

```bash
cd client
npm install
npm run dev
```

Frontend starts at: http://localhost:5173

---

## API Endpoints

### Auth
| Method | Endpoint                     | Access    | Description              |
|--------|------------------------------|-----------|--------------------------|
| POST   | /api/auth/register           | Public    | Create account           |
| POST   | /api/auth/login              | Public    | Login, get JWT           |
| GET    | /api/auth/me                 | Protected | Get current user         |
| PUT    | /api/auth/profile            | Protected | Update job-search profile|
| PUT    | /api/auth/change-password    | Protected | Change password          |
| POST   | /api/auth/logout             | Protected | Logout (client clears)   |

### Resume
| Method | Endpoint              | Description                    |
|--------|-----------------------|--------------------------------|
| GET    | /api/resume           | Fetch resume (auto-creates)    |
| PUT    | /api/resume           | Save / update full resume      |
| PATCH  | /api/resume/section   | Update one section only        |
| DELETE | /api/resume           | Delete entire resume           |

### Jobs
| Method | Endpoint                        | Description                    |
|--------|---------------------------------|--------------------------------|
| GET    | /api/jobs/search?role=&location=| Scrape live job listings        |
| GET    | /api/jobs/applications          | List all user applications     |
| POST   | /api/jobs/applications          | Manually log an application    |
| PUT    | /api/jobs/applications/:id      | Update status / notes          |
| DELETE | /api/jobs/applications/:id      | Delete application             |
| POST   | /api/jobs/auto-apply            | Trigger Puppeteer auto-apply   |
| GET    | /api/jobs/stats                 | Dashboard summary stats        |

---

## Features

- **JWT Authentication** — register, login, protected routes
- **Resume Editor** — real-time editing across 4 tabs (personal, skills, projects, education)
- **Job Search** — scrapes Naukri, Indeed, LinkedIn simultaneously
- **Auto-Apply** — Puppeteer fills and submits job application forms
- **Application Tracker** — status pipeline (Saved → Applied → Interview → Offered)
- **Cron Scheduler** — runs auto-apply every 6 hours for opted-in users
- **Stats Dashboard** — count cards for applied, interviews, offers, rejections

---

## Tech Stack

| Layer      | Technology                          |
|------------|-------------------------------------|
| Frontend   | React 18, Vite, Tailwind CSS        |
| Backend    | Node.js, Express 4                  |
| Database   | MongoDB + Mongoose                  |
| Auth       | JWT (jsonwebtoken), bcryptjs        |
| Scraping   | Axios + Cheerio                     |
| Automation | Puppeteer (headless Chrome)         |
| Scheduling | node-cron                           |
| Validation | express-validator                   |

---

## Important Notes

1. **Auto-apply success rate** depends on the target site's form structure. Works best on sites with standard HTML forms. LinkedIn/Indeed may require cookies/login.

2. **Rate limiting** — the `MAX_APPLY_PER_RUN` env var limits how many applications the bot sends per cron run. Keep this low (5-10) to avoid IP bans.

3. **Screenshots** are saved to `server/screenshots/` for every auto-apply attempt (success and failure).

4. **Puppeteer** downloads Chromium on first `npm install` (~170MB). This is normal.

5. **MongoDB Atlas** (free tier) — replace `MONGO_URI` with your Atlas connection string for cloud hosting.

---

## Deployment

### Backend (Render / Railway)
```bash
# Set environment variables in the dashboard
# Build command: npm install
# Start command: node index.js
```

### Frontend (Vercel / Netlify)
```bash
cd client
npm run build
# Deploy the dist/ folder
# Set VITE_API_URL environment variable if backend is on a different domain
```

---

## License

MIT — free to use, modify, and distribute.
