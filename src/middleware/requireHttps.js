function requireHttps(req, res, next) {
  if (process.env.NODE_ENV !== 'production') {
    return next();
  }

  const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();

  if (req.secure || forwardedProto === 'https') {
    return next();
  }

  return res.status(403).json({ error: 'HTTPS is required in production' });
}

module.exports = { requireHttps };
