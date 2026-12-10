const mongoose = require('mongoose');
const env = require('./env');

const connectDB = async (uri = env.mongoUri) => {
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000
  });
  if (env.nodeEnv !== 'test') {
    console.log(`[DB] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  }
  return conn;
};

const disconnectDB = async () => {
  await mongoose.connection.close();
};

module.exports = { connectDB, disconnectDB };
