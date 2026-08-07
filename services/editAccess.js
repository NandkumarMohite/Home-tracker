const crypto = require('crypto');

const EDIT_KEY = 'Kumar@9834900568';
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const tokenStore = new Map();

function cleanupExpiredTokens() {
  const now = Date.now();
  for (const [token, expiresAt] of tokenStore.entries()) {
    if (expiresAt <= now) {
      tokenStore.delete(token);
    }
  }
}

function isKeyValid(key) {
  return key === EDIT_KEY;
}

function issueToken() {
  cleanupExpiredTokens();
  const token = crypto.randomBytes(24).toString('hex');
  tokenStore.set(token, Date.now() + TOKEN_TTL_MS);
  return token;
}

function isTokenValid(token) {
  if (!token || typeof token !== 'string') return false;
  cleanupExpiredTokens();
  const expiresAt = tokenStore.get(token);
  if (!expiresAt) return false;
  if (expiresAt <= Date.now()) {
    tokenStore.delete(token);
    return false;
  }
  return true;
}

function revokeToken(token) {
  if (!token) return;
  tokenStore.delete(token);
}

module.exports = {
  TOKEN_TTL_MS,
  isKeyValid,
  issueToken,
  isTokenValid,
  revokeToken
};
