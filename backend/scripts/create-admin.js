import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase } from '../src/config/database.js';
import Admin from '../src/models/Admin.js';
import { normalizeEmail } from '../src/utils/normalize.js';

const email = normalizeEmail(process.env.ADMIN_EMAIL);
const password = process.env.ADMIN_PASSWORD;
const name = (process.env.ADMIN_NAME || '').trim();

if (!email || !password) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in the environment before running this script.');
  process.exit(1);
}
if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 12 || password.length > 200) {
  console.error('ADMIN_EMAIL must be valid and ADMIN_PASSWORD must be 12–200 characters.');
  process.exit(1);
}

try {
  await connectDatabase();
  await Admin.collection.createIndex({ bootstrapClaim: 1 }, { unique: true, partialFilterExpression: { bootstrapClaim: true } });
  if (await Admin.exists({})) {
    throw new Error('An admin already exists. This setup command will not change or add accounts.');
  }
  await Admin.create({ name: name.slice(0, 120), email, passwordHash: await bcrypt.hash(password, 12), bootstrapClaim: true });
  console.log('Created the first admin account.');
} catch (error) {
  console.error(`Admin setup failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
