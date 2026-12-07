const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');

function loadEnv() {
  const rootDir = path.resolve(__dirname, '../..');
  const envLocalPath = path.join(rootDir, '.env.local');
  const envPath = path.join(rootDir, '.env');

  if (fs.existsSync(envLocalPath)) {
    dotenv.config({ path: envLocalPath, quiet: true });
  }
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, quiet: true });
  }
}

loadEnv();

module.exports = { loadEnv };
