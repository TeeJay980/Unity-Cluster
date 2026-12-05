'use strict';

const { writePasses, parseJsonBody, sendJson } = require('../../lib/store');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }
  try {
    const body = await parseJsonBody(req);
    if (!Array.isArray(body.passes)) {
      return sendJson(res, 400, { error: 'passes array is required' });
    }
    await writePasses(body.passes);
    return sendJson(res, 200, { passes: body.passes });
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }
};
