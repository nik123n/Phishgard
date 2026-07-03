const express = require('express');
const cors    = require('cors');
const dotenv  = require('dotenv');

dotenv.config();

const connectDB = require('./config/db');
const scanRoutes  = require('./routes/scanRoutes');
const adminRoutes = require('./routes/adminRoutes');
const userRoutes  = require('./routes/userRoutes');

connectDB();

const app = express();

app.use(express.json());

// Production CORS — allow configured origins or all in dev
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
  : ['http://localhost:5173', 'http://localhost:3000'];

// Always include the production Vercel URL
const productionOrigins = [
  'https://phishguard-ai.vercel.app',
  ...allowedOrigins
];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile, curl, Postman) or matched origins
    if (!origin || productionOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

// Health check endpoint
app.get('/', (req, res) => res.json({ status: 'PhishGuard API running', env: process.env.NODE_ENV }));
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Routes
app.use('/api/auth',  require('./routes/auth'));
app.use('/api/scan',  scanRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/user',  userRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`));