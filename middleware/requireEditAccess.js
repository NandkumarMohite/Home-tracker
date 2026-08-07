const { isTokenValid } = require('../services/editAccess');

function requireEditAccess(req, res, next) {
  const token = req.headers['x-edit-token'];
  if (!isTokenValid(token)) {
    return res.status(403).json({
      error: 'Edit access locked. Enter valid key to edit data.'
    });
  }
  next();
}

module.exports = requireEditAccess;
