const mongoose = require('mongoose');

/**
 * Connect to MongoDB using MONGO_URI from environment variables.
 */
async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGO_URI || 'mongodb://localhost:27017/edutrack';
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(mongoUri);
  return conn;
}

module.exports = { connectDB };
