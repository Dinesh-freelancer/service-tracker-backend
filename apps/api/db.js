const path = require('path');
const dotenv = require('dotenv');

// Load .env from apps/api/ (primary) or root (fallback)
const apiEnvPath = path.resolve(__dirname, '.env');
const result = dotenv.config({ path: apiEnvPath });
if (result.error) {
    const rootEnvPath = path.resolve(__dirname, '../../.env');
    dotenv.config({ path: rootEnvPath });
}

const mysql = require('mysql2/promise');

const dbHost = process.env.DB_HOST || 'localhost';
const isLocal = ['localhost', '127.0.0.1', '::1'].includes(dbHost);
const useSsl = process.env.DB_SSL ? process.env.DB_SSL === 'true' : !isLocal;

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'service_db',
    port: process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    dateStrings: true,
    // TiDB Cloud requires TLS. Enabled automatically for non-local hosts;
    // override with DB_SSL=true/false. TiDB uses a public CA, so Node's default trust store works.
    ssl: useSsl ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined
});

module.exports = pool;