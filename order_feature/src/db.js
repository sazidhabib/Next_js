const sql = require('mssql');

const dbConfig = {
  server: process.env.DB_SERVER || 'localhost',
  port: Number.parseInt(process.env.DB_PORT || '1433', 10),
  database: process.env.DB_DATABASE || 'DrinksOrderDB',
  user: process.env.DB_USER || 'sa',
  password: process.env.DB_PASSWORD || '',
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE !== 'false',
    connectTimeout: 5000,
    requestTimeout: 10000
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  }
};

let poolPromise = null;
let isDbConnected = false;

async function getPool() {
  if (!process.env.DB_PASSWORD) {
    isDbConnected = false;
    return null;
  }

  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool(dbConfig)
      .connect()
      .then((pool) => {
        isDbConnected = true;
        console.log(`[DB] Connected to Microsoft SQL Server (${dbConfig.server}/${dbConfig.database})`);
        pool.on('error', (err) => {
          console.error('[DB] Pool error:', err.message);
          isDbConnected = false;
          poolPromise = null;
        });
        return pool;
      })
      .catch((err) => {
        console.warn(`[DB] MSSQL unavailable (${err.message}). Running in Demo Memory Mode.`);
        isDbConnected = false;
        poolPromise = null;
        return null;
      });
  }

  return poolPromise;
}

function getDbStatus() {
  return {
    connected: isDbConnected,
    mode: isDbConnected ? 'mssql' : 'demo',
    server: dbConfig.server,
    database: dbConfig.database
  };
}

module.exports = {
  sql,
  getPool,
  getDbStatus
};
