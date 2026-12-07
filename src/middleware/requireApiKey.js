const { findApiKeyRecord: defaultFindApiKeyRecord } = require('../services/apiKeys');

const UNAUTHORIZED_BODY = Object.freeze({ error: 'Unauthorized' });

function createRequireApiKey({ findActiveApiKey = defaultFindApiKeyRecord } = {}) {
  return async function requireApiKey(req, res, next) {
    const apiKey = req.get('X-API-Key');
    if (typeof apiKey !== 'string' || apiKey.length === 0) {
      return res.status(401).json(UNAUTHORIZED_BODY);
    }

    try {
      const record = await findActiveApiKey({ apiKey });
      if (!record) {
        return res.status(401).json(UNAUTHORIZED_BODY);
      }

      req.companyId = record.company_id;
      req.apiKeyId = record.id;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = {
  createRequireApiKey,
  UNAUTHORIZED_BODY,
};
