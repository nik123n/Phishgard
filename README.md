# PhishGuard AI 🛡️

**PhishGuard AI** is a production-grade, multi-layer phishing detection platform powered by Machine Learning, Network Threat Intelligence, and Automated Incident Response (SOAR).

[![CI/CD Pipeline](https://github.com/YOUR_GITHUB_USERNAME/phishguard-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/YOUR_GITHUB_USERNAME/phishguard-ai/actions/workflows/ci.yml)
[![Frontend Deploy](https://github.com/YOUR_GITHUB_USERNAME/phishguard-ai/actions/workflows/deploy-frontend.yml/badge.svg)](https://github.com/YOUR_GITHUB_USERNAME/phishguard-ai/actions/workflows/deploy-frontend.yml)

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│                   PhishGuard AI                     │
├─────────────┬──────────────────┬───────────────────┤
│  Frontend   │     Backend      │    AI Service      │
│  React+Vite │  Node+Express    │  Python Flask      │
│  (Vercel)   │    (Render)      │    (Render)        │
├─────────────┴──────────────────┴───────────────────┤
│               MongoDB Atlas (Database)              │
└─────────────────────────────────────────────────────┘
```

## ✨ Features

- **AI-Powered Detection** — Logistic Regression + TF-IDF trained on phishing datasets
- **Multi-Layer XDR Analysis** — Content scoring + Network threat correlation
- **IP Reputation Engine** — AbuseIPDB integration with in-memory caching
- **Auto Quarantine** — High-risk emails held for admin review
- **SOAR Playbooks** — Automated incident response workflows
- **Whitelist Management** — Domain-level trust system
- **Forensic Highlighting** — Visual threat indicators
- **Role-Based Access** — User / Security Analyst roles
- **PDF Report Generation** — Downloadable scan reports
- **7-Day Trend Analytics** — Admin dashboard with charts

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- Node.js 18+
- Python 3.9+
- MongoDB (local or Atlas URI)

### 1. Clone & Install
```bash
git clone https://github.com/YOUR_GITHUB_USERNAME/phishguard-ai.git
cd phishguard-ai
npm run install:all
```

### 2. Configure Environment Variables

**Backend** — create `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/phishing-defense-db
JWT_SECRET=your_strong_jwt_secret_here
JWT_EXPIRES_IN=24h
ABUSEIPDB_API_KEY=your_abuseipdb_key_here
SOAR_ENABLED=false
QUARANTINE_THRESHOLD=80
```

**Frontend** — create `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Install Python dependencies
```bash
cd backend/ai
pip install -r requirements.txt
```

### 4. Train the AI Model (first time only)
```bash
cd backend/ai
python train_model.py
```

### 5. Start All Services
```bash
npm run dev
```

This starts:
- 🟢 Express backend on `http://localhost:5000`
- 🟣 Vite frontend on `http://localhost:5173`
- 🟡 Flask AI service on `http://localhost:5001`

---

## 🌐 Production URLs

| Service | URL |
|---|---|
| **Frontend** | `https://phishguard-ai.vercel.app` |
| **Backend API** | `https://phishguard-api.onrender.com` |
| **AI Service** | `https://phishguard-flask.onrender.com` |
| **Database** | MongoDB Atlas |

---

## 📁 Project Structure

```
phishguard-ai/
├── frontend/                 # React + Vite
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # Route pages
│   │   └── services/        # API client + report generator
│   └── vite.config.js
│
├── backend/                  # Express.js API
│   ├── src/
│   │   ├── config/          # Database connection
│   │   ├── controllers/     # Request handlers
│   │   ├── middleware/      # Auth + role guards
│   │   ├── models/          # Mongoose schemas
│   │   ├── routes/          # API routes
│   │   ├── services/        # AbuseIPDB, SOAR
│   │   └── utils/           # Domain utilities
│   └── ai/                  # Python AI microservice
│       ├── app.py           # Flask server
│       ├── train_model.py   # Model training script
│       └── data/            # Training dataset
│
└── .github/workflows/        # CI/CD pipelines
```

---

## 🔑 API Reference

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login, returns JWT |

### Scan
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/scan/email` | Scan email for phishing |
| GET | `/api/scan/history` | Paginated scan history |
| GET | `/api/scan/stats` | User scan statistics |
| GET | `/api/scan/report/:id` | Generate scan report |
| GET | `/api/scan/check-ip` | Standalone IP lookup |

### Admin
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/incidents` | All incidents |
| GET | `/api/admin/quarantine` | Quarantined emails |
| GET | `/api/admin/trend-data` | 7-day analytics |

---

## 🔒 Security

- All secrets stored in environment variables / GitHub Secrets
- JWT authentication with configurable expiry
- Role-based access control (RBAC)
- CORS configured for production domains
- No sensitive data committed to repository

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.
