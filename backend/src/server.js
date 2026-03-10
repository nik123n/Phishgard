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
app.use(cors());

// Routes
app.use('/api/auth',  require('./routes/auth'));
app.use('/api/scan',  scanRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/user',  userRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));