'use strict';

const { DEFAULT_ADMINS, readSettings, parseJsonBody, sendJson } = require('../lib/store');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }
  try {
    const body = await parseJsonBody(req);
    const settings = await readSettings();
    const enteredUser = String(body.username || '').trim().toLowerCase();
    const enteredPass = String(body.password || '');
    const matched = (settings.admins || DEFAULT_ADMINS).find(
      (a) => a.username.toLowerCase() === enteredUser && a.password === enteredPass
    );
    if (matched) {
      return sendJson(res, 200, {
        ok: true,
        admin: { name: matched.name, username: matched.username },
      });
    }
    return sendJson(res, 200, { ok: false });
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }
};
