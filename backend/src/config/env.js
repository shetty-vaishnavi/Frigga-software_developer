const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parseOrigins = (value) => {
  if (!value) return ['http://localhost:5173'];
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cloudpulse',
  clientOrigins: parseOrigins(process.env.CLIENT_ORIGIN),
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'true',
  seedOnMemory: process.env.SEED_ON_MEMORY === 'true',
};

module.exports = env;
