const express = require('express');
const cors    = require('cors');
const path    = require('path');
require('dotenv').config();

const app = express();

// ── Middleware ────────────────────────────────
// CORS: allow any origin (localhost, phone on the same WiFi, etc.)
// Note: origin: true works together with credentials: true
app.use(cors({
  origin: true,
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Static files (uploaded images) ───────────
// Access from React: http://<laptop-ip>:5000/uploads/filename.jpg
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Routes ────────────────────────────────────
app.use('/api/auth',    require('./routes/auth'));
app.use('/api/admin',   require('./routes/admin'));
app.use('/api/doctor',  require('./routes/doctor'));
app.use('/api/patient', require('./routes/patient'));
app.use('/api/chat',    require('./routes/chat'));

// ── Health Check ──────────────────────────────
app.get('/', (req, res) => {
  res.json({ success: true, message: 'Hospital API is running!' });
});

// ── 404 Handler ───────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found.`,
  });
});

// ── Global Error Handler ──────────────────────
app.use((err, req, res, next) => {
  console.error('Server error:', err.message);
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: err.message || 'Internal server error.',
  });
});

// ── Start Server ──────────────────────────────
// '0.0.0.0' makes the server reachable from other devices on the network
const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Network access: http://<your-laptop-IP>:${PORT}`);
});