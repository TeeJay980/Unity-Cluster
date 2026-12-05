'use strict';

const {
  readSettings,
  writeSettings,
  sanitizePublicSettings,
  parseJsonBody,
  sendJson,
} = require('../lib/store');

module.exports = async (req, res) => {
  try {
    if (req.method === 'GET') {
      const settings = await readSettings();
      return sendJson(res, 200, { settings: sanitizePublicSettings(settings) });
    }
    if (req.method === 'POST') {
      const body = await parseJsonBody(req);
      const saved = await writeSettings(body || {});
      return sendJson(res, 200, { settings: sanitizePublicSettings(saved) });
    }
    return sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, err.statusCode || 400, { error: err.message });
  }
};
