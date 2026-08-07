const express = require('express');
const router = express.Router();
const { TOKEN_TTL_MS, isKeyValid, issueToken, isTokenValid, revokeToken } = require('../services/editAccess');

router.get('/status', (req, res) => {
  const token = req.headers['x-edit-token'];
  res.json({ allowed: isTokenValid(token) });
});

router.post('/unlock', (req, res) => {
  const { key } = req.body;
  if (!isKeyValid(key)) {
    return res.status(401).json({ error: 'Invalid edit key' });
  }

  const token = issueToken();
  res.json({
    message: 'Edit access granted',
    token,
    expiresInMs: TOKEN_TTL_MS
  });
});

router.post('/lock', (req, res) => {
  const token = req.headers['x-edit-token'];
  revokeToken(token);
  res.json({ message: 'Edit access locked' });
});

module.exports = router;
