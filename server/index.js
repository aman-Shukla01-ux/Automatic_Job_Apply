const express    = require('express');
const mongoose   = require('mongoose');
const cors       = require('cors');
const path       = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

// Import cron scheduler (starts automatically when required)
require('./cron/scheduler');

const app = express();

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/auth',   require('./routes/auth'));
app.use('/api/resume', require('./routes/resume'));
app.use('/api/jobs',   require('./routes/jobs'));

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/', (_req, res) => {
  res.json({ success: true, message: 'Smart Job Apply API is running' });
});

// ── Global error handler ──────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error('[Error]', err.stack);
  res.status(500).json({ success: false, message: 'Something went wrong' });
});

// ── Connect to MongoDB & start server ─────────────────────────────────────────
const PORT = process.env.PORT || 5001;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error('MongoDB connection failed: MONGO_URI is not defined. Check your .env file.');
  process.exit(1);
}

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('MongoDB connected successfully');
    app.listen(PORT, () =>
      console.log(`Server running on http://localhost:${PORT}`)
    );
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
