const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;

/**
 * Connects to MongoDB using either the configured MONGODB_URI or an ephemeral
 * mongodb-memory-server instance when USE_IN_MEMORY_DB=true.
 */
async function connectDB(overrideUri) {
  let targetUri = overrideUri || env.mongoUri;

  if (!overrideUri && env.useInMemoryDb) {
    // Loaded lazily so production deployments never require devDependencies.
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    targetUri = memoryServer.getUri();
    console.log('[db] Started in-memory MongoDB instance');
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(targetUri, {
    serverSelectionTimeoutMS: 5000,
  });

  console.log(`[db] Connected to MongoDB (${mongoose.connection.name})`);
  return mongoose.connection;
}

/**
 * Cleanly closes Mongoose and stops any in-memory MongoDB instance.
 */
async function disconnectDB() {
  await mongoose.connection.close();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
