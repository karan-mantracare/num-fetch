const crypto = require('node:crypto');
const { getPool } = require('../db/pool');

class CompanyNotFoundError extends Error {
  constructor(companyId) {
    super(`Company with ID ${companyId} does not exist`);
    this.name = 'CompanyNotFoundError';
  }
}

function getPepper() {
  const pepper = process.env.API_KEY_PEPPER;
  if (!pepper) {
    throw new Error('API_KEY_PEPPER environment variable is required');
  }
  return pepper;
}

function computeKeyDigest(apiKey, pepper = getPepper()) {
  return crypto.createHmac('sha256', pepper).update(apiKey, 'utf8').digest('hex');
}

function generatePlaintextKey() {
  return `nf_${crypto.randomBytes(32).toString('base64url')}`;
}

function parseCompanyId(value) {
  if (value === undefined || value === null || String(value).trim() === '') {
    throw new Error('Company ID is required');
  }
  const parsedId = Number(value);
  if (!Number.isSafeInteger(parsedId) || parsedId <= 0) {
    throw new Error('Company ID must be a positive integer');
  }
  return parsedId;
}

async function generateCompanyApiKey({ companyId, pool = getPool(), pepper = getPepper() }) {
  const parsedCompanyId = parseCompanyId(companyId);

  const companyResult = await pool.query(
    'SELECT id FROM company WHERE id = $1 LIMIT 1',
    [parsedCompanyId]
  );
  if (companyResult.rowCount === 0) {
    throw new CompanyNotFoundError(parsedCompanyId);
  }

  const plaintextKey = generatePlaintextKey();
  const keyDigest = computeKeyDigest(plaintextKey, pepper);

  const insertResult = await pool.query(
    `INSERT INTO "api-key" (company_id, api_key)
     VALUES ($1, $2)
     RETURNING id, company_id, created_at`,
    [parsedCompanyId, keyDigest]
  );

  const row = insertResult.rows[0];
  return {
    id: row.id,
    company_id: row.company_id,
    created_at: row.created_at,
    key: plaintextKey,
  };
}

async function findApiKeyRecord({ apiKey, pool = getPool(), pepper = getPepper() }) {
  if (typeof apiKey !== 'string' || apiKey.length === 0) {
    return null;
  }

  const keyDigest = computeKeyDigest(apiKey, pepper);
  const result = await pool.query(
    `SELECT id, company_id
     FROM "api-key"
     WHERE api_key = $1
     LIMIT 1`,
    [keyDigest]
  );

  return result.rows[0] || null;
}

module.exports = {
  CompanyNotFoundError,
  getPepper,
  computeKeyDigest,
  generatePlaintextKey,
  parseCompanyId,
  generateCompanyApiKey,
  findApiKeyRecord,
};
