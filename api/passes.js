'use strict';

const { readPasses, writePasses, parseJsonBody, sendJson } = require('../lib/store');

module.exports = async (req, res) => {
  try {
    if (req.method === 'GET') {
      const passes = await readPasses();
      return sendJson(res, 200, { passes });
    }
    if (req.method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body || !body.visitorName || !body.visitorPhone || !body.code) {
        return sendJson(res, 400, { error: 'visitorName, visitorPhone, and code are required' });
      }
      const passes = await readPasses();
      passes.unshift(body);
      await writePasses(passes);
      return sendJson(res, 201, { created: body, passes });
    }
    return sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }
};
