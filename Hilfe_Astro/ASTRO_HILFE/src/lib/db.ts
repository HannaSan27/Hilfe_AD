import mysql from 'mysql2/promise';
import { readFileSync } from 'node:fs';

const env = (nombre: string) => process.env[nombre] ?? import.meta.env[nombre];

export const pool = mysql.createPool({
  host: env('DB_HOST') ?? '127.0.0.1',
  user: env('DB_USER') ?? 'root',
  password: env('DB_PASSWORD') ?? '',
  database: env('DB_NAME') ?? 'hilfe',
  port: Number(env('DB_PORT') ?? 3306),
  ssl: env('DB_SSL') === 'true' ? { ca: readFileSync('ca.pem', 'utf8') } : undefined,
  waitForConnections: true,
  connectionLimit: 10,
});
