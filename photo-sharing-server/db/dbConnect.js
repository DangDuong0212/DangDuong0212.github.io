const mongoose = require('mongoose');
require('dotenv').config();

async function dbConnect() {
  if (!process.env.DB_URL) throw new Error('DB_URL is missing. Configure it in .env.');
  await mongoose.connect(process.env.DB_URL, { serverSelectionTimeoutMS: 10000 });
  console.log('Successfully connected to MongoDB!');
}
module.exports = dbConnect;
