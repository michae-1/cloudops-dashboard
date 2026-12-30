
const { Pool } = require('pg');
const path = require('path');

// Load environment variables from project root.
require('dotenv').config({
  path: path.resolve(__dirname, '../../../.env')
});

// Validate required database configuration.
const requiredVariables = [
  'DB_HOST',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD'
];

const missingVariables = requiredVariables.filter(
  variable => !process.env[variable]
);

if (missingVariables.length > 0) {
  throw new Error(
    `Missing required database environment variables: ${missingVariables.join(', ')}`
  );
}

// PostgreSQL connection pool.
const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,

  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000
});

// Handle unexpected errors on idle clients.
pool.on('error', error => {
  console.error(
    'Unexpected PostgreSQL pool error:',
    error.message
  );
});

module.exports = pool;
