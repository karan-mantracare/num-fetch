const express = require('express');
const { createRequireApiKey } = require('../middleware/requireApiKey');
const { lookupPhoneNumber, PhoneValidationError } = require('../services/phoneLookup');
const { renderApiDocHtml } = require('../views/apiDoc');

function createNumFetchRouter({ findActiveApiKey } = {}) {
  const router = express.Router();
  const requireApiKey = createRequireApiKey({ findActiveApiKey });

  router.get('/num-fetch/api-doc', (_req, res) => {
    res.status(200).type('html').send(renderApiDocHtml());
  });

  router.post('/num-fetch', requireApiKey, (req, res, next) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ error: 'Request body must be a JSON object' });
    }

    const keys = Object.keys(req.body);
    if (keys.length !== 1 || keys[0] !== 'phone') {
      return res.status(400).json({ error: 'Request body must contain only the "phone" field' });
    }

    try {
      const result = lookupPhoneNumber(req.body.phone);
      return res.status(200).json(result);
    } catch (err) {
      if (err instanceof PhoneValidationError) {
        return res.status(400).json({ error: err.message });
      }
      return next(err);
    }
  });

  return router;
}

module.exports = { createNumFetchRouter };
