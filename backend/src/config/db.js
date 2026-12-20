import mongoose from 'mongoose';

// Connect to MongoDB Atlas (or any URI passed via MONGO_URI)
export async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) {
    throw new Error('MONGO_URI is missing. Copy server/.env.example to server/.env and set it.');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}
