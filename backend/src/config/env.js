const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const requiredVars = ['MONGO_URI', 'JWT_SECRET'];

const validateEnv = () => {
  if (process.env.NODE_ENV === 'test') {
    return;
  }
  const missing = requiredVars.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
};

validateEnv();

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/campus_placement_helper',
  jwtSecret: process.env.JWT_SECRET || 'test_jwt_secret_key_for_ci_only',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  maxFileSizeBytes: (parseInt(process.env.MAX_FILE_SIZE_MB || '2', 10)) * 1024 * 1024,
  uploadRoot: path.resolve(__dirname, '../../uploads')
};
