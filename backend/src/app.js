const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const healthRoutes = require('./routes/healthRoutes');
const incidentRoutes = require('./routes/incidentRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (curl, health checks, automated tests)
        if (!origin) return callback(null, true);
        if (env.clientOrigins.includes(origin) || env.nodeEnv === 'development') {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} is not allowed by CORS`));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '100kb' }));

  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      name: 'CloudPulse Incident & Postmortem Tracker API',
      version: '1.0.0',
      endpoints: {
        health: '/api/health',
        incidents: '/api/incidents',
        stats: '/api/incidents/stats',
      },
    });
  });

  app.use('/api/health', healthRoutes);
  app.use('/api/incidents', incidentRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
