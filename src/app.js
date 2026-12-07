const express = require('express');
const { requireHttps } = require('./middleware/requireHttps');
const { createNumFetchRouter } = require('./routes/numFetch');

function createApp({ findActiveApiKey } = {}) {
  const app = express();
  app.disable('x-powered-by');

  app.use(requireHttps);
  app.use(express.json());

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'Invalid JSON body' });
    }
    return next(err);
  });

  const numFetchRouter = createNumFetchRouter({ findActiveApiKey });
  app.use(numFetchRouter);
  app.use('/num_fetch', numFetchRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use((err, _req, res, _next) => {
    console.error('Unhandled request error:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = { createApp };
