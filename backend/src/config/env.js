import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// Resolve backend/.env relative to this file so the server starts from any working directory.
dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

const REQUIRED_VARIABLES = ['SUPABASE_URL', 'SUPABASE_KEY', 'SUPABASE_SERVICE_KEY'];
const missing = REQUIRED_VARIABLES.filter((name) => !process.env[name]);

if (missing.length > 0) {
  console.error(`Missing required environment variable(s): ${missing.join(', ')}`);
  console.error('Copy backend/.env.example to backend/.env and fill in your Supabase credentials.');
  process.exit(1);
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:4173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseAnonKey: process.env.SUPABASE_KEY,
  supabaseServiceKey: process.env.SUPABASE_SERVICE_KEY,
};
