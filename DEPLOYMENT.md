# PhishGuard AI — Full Deployment Guide

This guide covers deploying PhishGuard AI to production using:
- **Frontend** → Vercel (free)
- **Backend** → Render (free)
- **AI Service** → Render (free)
- **Database** → MongoDB Atlas (free)
- **CI/CD** → GitHub Actions (free)

---

## Step 1: GitHub Repository Setup

```bash
# From the project root
cd CP/

git init
git add .
git commit -m "Initial project setup — PhishGuard AI"

# Create a new GitHub repository at https://github.com/new
# Name it: phishguard-ai
# Visibility: Public or Private

git remote add origin https://github.com/YOUR_USERNAME/phishguard-ai.git
git branch -M main
git push -u origin main
```

---

## Step 2: MongoDB Atlas (Database)

1. Go to https://cloud.mongodb.com
2. Create free account → **Build a Cluster** → choose **M0 Free Tier**
3. Region: AWS / us-east-1 (or nearest)
4. Once created → **Connect** → **Drivers** → copy the connection string:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/phishing-defense-db
   ```
5. Network Access → **Add IP Address** → `0.0.0.0/0` (allow all — for Render's dynamic IPs)
6. Save this connection string as `MONGO_URI`

---

## Step 3: Deploy AI Service to Render

1. Go to https://render.com → **New** → **Web Service**
2. Connect your GitHub repo
3. Configure:
   - **Name**: `phishguard-flask`
   - **Root Directory**: `backend/ai`
   - **Environment**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn app:app --bind 0.0.0.0:$PORT --workers 1 --timeout 120`
   - **Plan**: Free
4. **Environment Variables** (none required for base AI service)
5. Click **Create Web Service**
6. Wait for deploy. Note your URL: `https://phishguard-flask.onrender.com`

---

## Step 4: Deploy Backend to Render

1. Go to https://render.com → **New** → **Web Service**
2. Connect your GitHub repo
3. Configure:
   - **Name**: `phishguard-api`
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: Free
4. **Environment Variables** — add ALL of these in the Render dashboard:

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `PORT` | `10000` |
| `MONGO_URI` | `mongodb+srv://...` (from Atlas Step 2) |
| `JWT_SECRET` | Run: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |
| `JWT_EXPIRES_IN` | `24h` |
| `ABUSEIPDB_API_KEY` | Your AbuseIPDB key |
| `AI_SERVICE_URL` | `https://phishguard-flask.onrender.com` |
| `SOAR_ENABLED` | `false` |
| `QUARANTINE_THRESHOLD` | `80` |
| `ALLOWED_ORIGINS` | `https://phishguard-ai.vercel.app` |

5. Click **Create Web Service**
6. Note your URL: `https://phishguard-api.onrender.com`

---

## Step 5: Deploy Frontend to Vercel

### Option A: Vercel Dashboard (Easiest)

1. Go to https://vercel.com → **Add New Project**
2. Import your GitHub repository
3. Configure:
   - **Root Directory**: `frontend`
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. **Environment Variables**:

| Key | Value |
|-----|-------|
| `VITE_API_URL` | `https://phishguard-api.onrender.com/api` |

5. Click **Deploy**
6. Your app is live at: `https://phishguard-ai.vercel.app`

### Option B: Vercel CLI

```bash
npm install -g vercel
cd frontend
vercel --prod
```

---

## Step 6: Configure GitHub Secrets for CI/CD

Go to your GitHub repo → **Settings** → **Secrets and variables** → **Actions**

Add these secrets:

| Secret Name | Value | How to get it |
|-------------|-------|---------------|
| `VERCEL_TOKEN` | Vercel API token | https://vercel.com/account/tokens |
| `VERCEL_ORG_ID` | Your Vercel org ID | `vercel whoami` or Vercel settings |
| `VERCEL_PROJECT_ID` | Your Vercel project ID | Vercel project settings |
| `RENDER_DEPLOY_HOOK_BACKEND` | Render deploy hook URL | Render → Service → Settings → Deploy Hook |
| `RENDER_DEPLOY_HOOK_AI` | Render deploy hook URL | Render → AI Service → Settings → Deploy Hook |

> **How to get Render deploy hooks:**
> Render Dashboard → Your Service → Settings → Deploy Hooks → Create Hook → Copy URL

---

## Step 7: Verify Everything Works

Test these endpoints:

```bash
# AI Service health check
curl https://phishguard-flask.onrender.com/health

# Backend health check
curl https://phishguard-api.onrender.com/health

# Test a scan
curl -X POST https://phishguard-api.onrender.com/api/scan/email \
  -H "Content-Type: application/json" \
  -d '{"text": "Urgent: verify your account now to avoid suspension"}'

# Frontend (open in browser)
# https://phishguard-ai.vercel.app
```

---

## CI/CD: How Automatic Deployment Works

After completing setup, every push to `main` triggers this pipeline:

```
git push origin main
        │
        ▼
┌─────────────────────────────────┐
│   GitHub Actions: ci.yml        │
│   - Build frontend              │
│   - Check backend syntax        │
│   - Check Python syntax         │
└────────────┬────────────────────┘
             │ (if all pass)
    ┌────────┼────────┐
    ▼        ▼        ▼
Vercel   Render    Render
Frontend Backend   Flask AI
deploys  deploys   deploys
    │        │        │
    └────────┴────────┘
             │
             ▼
    ✅ Production Updated
```

- Changes to `frontend/**` → triggers Vercel deployment
- Changes to `backend/src/**` → triggers Render backend deployment
- Changes to `backend/ai/**` → triggers Render Flask deployment

---

## Optional: Docker Deployment (Self-Hosted)

If you want to self-host using Docker:

```bash
# Development
docker-compose up

# Production (with env file)
cp backend/.env.example backend/.env
# Edit backend/.env with real values

docker-compose up -d --build
```

Access at: `http://localhost:3000`

---

## Troubleshooting

### Render free tier sleeps after 15 min
The free tier spins down after inactivity. First request after sleep takes ~30s.
- Fix: Upgrade to Starter plan ($7/mo) or use a cron job to ping `/health` every 10 min

### AI model not found on Render
The `phishing_model.pkl` is excluded from Git (binary file). Options:
1. Upload model to an S3 bucket and load it at startup
2. Retrain on first startup (add to Dockerfile)
3. Use Simulation Mode (app works without .pkl)

### CORS errors in production
Add your Vercel URL to `ALLOWED_ORIGINS` in the Render backend environment:
```
ALLOWED_ORIGINS=https://phishguard-ai.vercel.app
```

### MongoDB Atlas connection refused
- Check Network Access → add `0.0.0.0/0`
- Verify the MONGO_URI includes your actual username and password
