const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { createApp } = require('../src/app');
const {
  CompanyNotFoundError,
  generateCompanyApiKey,
  findApiKeyRecord,
} = require('../src/services/apiKeys');

function createMockPool() {
  let nextKeyId = 1;
  const companies = [{ id: 123, company_name: 'Acme Test' }];
  const apiKeys = [];

  return {
    apiKeys,
    async query(sql, params = []) {
      if (sql.includes('FROM company')) {
        const [id] = params;
        const company = companies.find((c) => c.id === id);
        return company ? { rowCount: 1, rows: [{ id: company.id }] } : { rowCount: 0, rows: [] };
      }

      if (sql.includes('INSERT INTO "api-key"')) {
        const [companyId, apiKeyDigest] = params;
        const row = {
          id: nextKeyId++,
          company_id: companyId,
          api_key: apiKeyDigest,
          created_at: new Date(),
          update_at: new Date(),
        };
        apiKeys.push(row);
        return { rowCount: 1, rows: [row] };
      }

      if (sql.includes('FROM "api-key"')) {
        const [apiKeyDigest] = params;
        const row = apiKeys.find((r) => r.api_key === apiKeyDigest);
        return row
          ? { rowCount: 1, rows: [{ id: row.id, company_id: row.company_id }] }
          : { rowCount: 0, rows: [] };
      }

      throw new Error(`Unexpected query in mock pool: ${sql}`);
    },
  };
}

function requestJson(baseUrl, { method = 'POST', path = '/num-fetch', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const payload = typeof body === 'string' ? body : body !== undefined ? JSON.stringify(body) : undefined;

    const req = http.request(
      url,
      {
        method,
        headers: {
          ...(payload !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...headers,
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          let parsed;
          try {
            parsed = JSON.parse(raw);
          } catch {
            parsed = raw;
          }
          resolve({ status: res.statusCode, body: parsed });
        });
      }
    );

    req.on('error', reject);
    if (payload !== undefined) {
      req.write(payload);
    }
    req.end();
  });
}

describe('POST /num-fetch', () => {
  const pepper = 'test-pepper-secret';
  let pool;
  let server;
  let baseUrl;
  let activeKey;

  before(async () => {
    pool = createMockPool();
    const app = createApp({
      findActiveApiKey: ({ apiKey }) => findApiKeyRecord({ apiKey, pool, pepper }),
    });
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(async () => {
    const created = await generateCompanyApiKey({ companyId: 123, pool, pepper });
    activeKey = created.key;
  });

  it('rejects unknown company IDs without creating an API key', async () => {
    const countBefore = pool.apiKeys.length;
    await assert.rejects(
      () => generateCompanyApiKey({ companyId: 9999, pool, pepper }),
      CompanyNotFoundError
    );
    assert.equal(pool.apiKeys.length, countBefore);
  });

  it('allows multiple API keys for the same company', async () => {
    const second = await generateCompanyApiKey({ companyId: 123, pool, pepper });
    assert.ok(second.key.startsWith('nf_'));
    assert.notEqual(second.key, activeKey);

    const res = await requestJson(baseUrl, {
      headers: { 'X-API-Key': second.key },
      body: { phone: '918076068155' },
    });
    assert.equal(res.status, 200);
  });

  it('returns identical phone_data for 918076068155 with and without leading +', async () => {
    const expected = {
      phone_data: {
        success: true,
        countryCode: '91',
        country: 'IN',
        nationalNumber: '8076068155',
        fullNumber: '+918076068155',
        internationalFormat: '+91 80760 68155',
      },
    };

    const withoutPlus = await requestJson(baseUrl, {
      headers: { 'X-API-Key': activeKey },
      body: { phone: '918076068155' },
    });
    assert.equal(withoutPlus.status, 200);
    assert.deepEqual(withoutPlus.body, expected);

    const withPlus = await requestJson(baseUrl, {
      headers: { 'X-API-Key': activeKey },
      body: { phone: '+918076068155' },
    });
    assert.equal(withPlus.status, 200);
    assert.deepEqual(withPlus.body, expected);

    const withLeadingSpace = await requestJson(baseUrl, {
      headers: { 'X-API-Key': activeKey },
      body: { phone: ' 918076068155 ' },
    });
    assert.equal(withLeadingSpace.status, 200);
    assert.deepEqual(withLeadingSpace.body, expected);

    const prefixed = await requestJson(baseUrl, {
      path: '/num_fetch/num-fetch',
      headers: { 'X-API-Key': activeKey },
      body: { phone: '918076068155' },
    });
    assert.equal(prefixed.status, 200);
    assert.deepEqual(prefixed.body, expected);
  });

  it('parses valid numbers from another country and preserves leading zeros', async () => {
    const usRes = await requestJson(baseUrl, {
      headers: { 'X-API-Key': activeKey },
      body: { phone: '14155552671' },
    });

    assert.equal(usRes.status, 200);
    assert.deepEqual(usRes.body, {
      phone_data: {
        success: true,
        countryCode: '1',
        country: 'US',
        nationalNumber: '4155552671',
        fullNumber: '+14155552671',
        internationalFormat: '+1 415 555 2671',
      },
    });

    const itRes = await requestJson(baseUrl, {
      headers: { 'X-API-Key': activeKey },
      body: { phone: '+39021234567' },
    });

    assert.equal(itRes.status, 200);
    assert.deepEqual(itRes.body, {
      phone_data: {
        success: true,
        countryCode: '39',
        country: 'IT',
        nationalNumber: '021234567',
        fullNumber: '+39021234567',
        internationalFormat: '+39 02 123 4567',
      },
    });
  });

  it('returns country as null for valid non-geographic numbers', async () => {
    const res = await requestJson(baseUrl, {
      headers: { 'X-API-Key': activeKey },
      body: { phone: '80012345678' },
    });

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      phone_data: {
        success: true,
        countryCode: '800',
        country: null,
        nationalNumber: '12345678',
        fullNumber: '+80012345678',
        internationalFormat: '+800 1234 5678',
      },
    });
  });

  it('rejects invalid numbers, unsupported characters, extra fields, and missing/non-string phone with 400', async () => {
    const cases = [
      { phone: '8076068155' },
      { phone: '+91123' },
      { phone: '91 8076068155' },
      { phone: '+91-80760-68155' },
      { phone: 'call +918076068155' },
      { phone: 918076068155 },
      { phone: '' },
      { phone: '918076068155', default_country: 'IN' },
      {},
    ];

    for (const payload of cases) {
      const res = await requestJson(baseUrl, {
        headers: { 'X-API-Key': activeKey },
        body: payload,
      });
      assert.equal(res.status, 400, `Expected 400 for payload ${JSON.stringify(payload)}`);
    }

    const badJson = await requestJson(baseUrl, {
      headers: { 'X-API-Key': activeKey },
      body: '{not-json',
    });
    assert.equal(badJson.status, 400);
  });

  it('returns identical 401 responses for missing and invalid API keys', async () => {
    const missing = await requestJson(baseUrl, {
      body: { phone: '918076068155' },
    });
    assert.equal(missing.status, 401);

    const invalid = await requestJson(baseUrl, {
      headers: { 'X-API-Key': 'nf_invalid_key' },
      body: { phone: '918076068155' },
    });
    assert.equal(invalid.status, 401);
    assert.deepEqual(invalid.body, missing.body);
  });

  it('enforces HTTPS in production', async () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const httpRes = await requestJson(baseUrl, {
        headers: { 'X-API-Key': activeKey },
        body: { phone: '918076068155' },
      });
      assert.equal(httpRes.status, 403);

      const httpsRes = await requestJson(baseUrl, {
        headers: {
          'X-API-Key': activeKey,
          'X-Forwarded-Proto': 'https',
        },
        body: { phone: '918076068155' },
      });
      assert.equal(httpsRes.status, 200);
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });

  it('serves GET /num-fetch/api-doc without an API key and matches the live endpoint response', async () => {
    const prevBaseUrl = process.env.PUBLIC_API_BASE_URL;
    delete process.env.PUBLIC_API_BASE_URL;

    try {
      const docRes = await requestJson(baseUrl, {
        method: 'GET',
        path: '/num-fetch/api-doc',
      });
      assert.equal(docRes.status, 200);
      assert.equal(typeof docRes.body, 'string');
      assert.ok(docRes.body.includes('POST'));
      assert.ok(docRes.body.includes('/num-fetch'));
      assert.ok(docRes.body.includes('X-API-Key: YOUR_API_KEY'));
      assert.ok(docRes.body.includes('https://platform.mantracare.com/num-fetch'));
      assert.ok(docRes.body.includes('copy-curl-btn'));
      assert.ok(!docRes.body.includes(activeKey));

      // Verify the documented sample response matches the actual POST /num-fetch endpoint
      const liveRes = await requestJson(baseUrl, {
        headers: { 'X-API-Key': activeKey },
        body: { phone: '+919876543210' },
      });
      assert.equal(liveRes.status, 200);
      assert.deepEqual(liveRes.body, {
        phone_data: {
          success: true,
          countryCode: '91',
          country: 'IN',
          nationalNumber: '9876543210',
          fullNumber: '+919876543210',
          internationalFormat: '+91 98765 43210',
        },
      });

      // Verify PUBLIC_API_BASE_URL is reflected when configured
      process.env.PUBLIC_API_BASE_URL = 'https://api.example.com/';
      const customDocRes = await requestJson(baseUrl, {
        method: 'GET',
        path: '/num-fetch/api-doc',
      });
      assert.equal(customDocRes.status, 200);
      assert.ok(customDocRes.body.includes('https://api.example.com/num-fetch'));
    } finally {
      if (prevBaseUrl === undefined) {
        delete process.env.PUBLIC_API_BASE_URL;
      } else {
        process.env.PUBLIC_API_BASE_URL = prevBaseUrl;
      }
    }
  });
});
