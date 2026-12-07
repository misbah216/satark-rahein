import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './src/config/db.js';
import authRoutes from './src/routes/authRoutes.js';
import quizRoutes from './src/routes/quizRoutes.js';
import chatRoutes from './src/routes/chatRoutes.js';
import adminRoutes from './src/routes/adminRoutes.js';
import safetyRoutes from './src/routes/safetyRoutes.js';
import leaderboardRoutes from './src/routes/leaderboardRoutes.js';

const app = express();

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set before starting the server.');
}

const localOrigins = process.env.NODE_ENV === 'production'
  ? []
  : ['http://127.0.0.1:5173'];
const configuredOrigins = [
  ...(process.env.CLIENT_ORIGIN || '').split(','),
  process.env.FRONTEND_URL || '',
]
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);
const allowedOrigins = new Set([...localOrigins, ...configuredOrigins]);

app.use(cors({
  origin(origin, callback) {
    let isVercelOrigin = false;
    if (origin) {
      try {
        const parsedOrigin = new URL(origin);
        isVercelOrigin = parsedOrigin.protocol === 'https:'
          && parsedOrigin.hostname.endsWith('.vercel.app')
          && !parsedOrigin.port;
      } catch {
        isVercelOrigin = false;
      }
    }

    if (
      !origin
      || allowedOrigins.has(origin)
      || /^http:\/\/localhost:\d+$/.test(origin)
      || isVercelOrigin
    ) {
      callback(null, true);
      return;
    }

    callback(new Error(`Not allowed by CORS: ${origin}`));
  },
  credentials: true,
}));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/safety', safetyRoutes);
app.use('/api/leaderboard', leaderboardRoutes);

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  });
