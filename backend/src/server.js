import app from './app.js';
import { env } from './config/env.js';

const server = app.listen(env.port, () => {
  console.log(`Ben Younes API listening on http://localhost:${env.port}/api`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${env.port} is already in use. Stop the other process or change PORT in backend/.env.`);
  } else {
    console.error(error);
  }
  process.exit(1);
});

const shutdown = (signal) => {
  console.log(`${signal} received — shutting down.`);
  server.close(() => process.exit(0));
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
