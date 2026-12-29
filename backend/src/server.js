import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase } from './config/database.js';

try {
  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be set to a value of at least 32 characters.');
  }
  await connectDatabase();
  const server = app.listen(env.port, () => {
    console.log(`Maareva API listening on port ${env.port}`);
  });

  const shutdown = signal => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
    console.log(`${signal} received; closing server.`);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
} catch (error) {
  console.error(`API startup failed: ${error.message}`);
  process.exit(1);
}
