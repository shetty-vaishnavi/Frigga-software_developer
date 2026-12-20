const express = require('express');
const mongoose = require('mongoose');

const router = express.Router();

const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

router.get('/', (_req, res) => {
  const readyState = mongoose.connection.readyState;
  const dbStatus = DB_STATES[readyState] || 'unknown';
  const healthy = readyState === 1;

  res.status(healthy ? 200 : 503).json({
    success: healthy,
    service: 'cloudpulse-api',
    status: healthy ? 'ok' : 'degraded',
    database: dbStatus,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
