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

    if (req.method === 'PATCH') {
      const body = await parseJsonBody(req);
      const id = body && body.id;
      const patch = (body && body.patch) || body || {};
      if (!id) {
        return sendJson(res, 400, { error: 'Pass id is required' });
      }

      const passes = await readPasses();
      const idx = passes.findIndex((p) => p.id === id);

      if (idx === -1) {
        if (body.fallbackPass && body.fallbackPass.id === id) {
          const merged = { ...body.fallbackPass, ...patch };
          passes.unshift(merged);
          await writePasses(passes);
          return sendJson(res, 200, { updated: merged, passes });
        }
        return sendJson(res, 404, { error: 'Pass not found' });
      }

      const current = passes[idx];
      if (patch.status === 'admitted') {
        if (current.status === 'admitted') {
          return sendJson(res, 409, {
            error: 'This one-time code has already been admitted.',
            alreadyAdmitted: true,
            pass: current,
            passes,
          });
        }
        if (current.status === 'revoked') {
          return sendJson(res, 409, {
            error: 'This pass has been revoked and cannot be admitted.',
            revoked: true,
            pass: current,
            passes,
          });
        }
      }

      passes[idx] = { ...current, ...patch };
      await writePasses(passes);
      return sendJson(res, 200, { updated: passes[idx], passes });
    }

    if (req.method === 'DELETE') {
      const reqUrl = new URL(req.url || '/', 'http://localhost');
      const id = reqUrl.searchParams.get('id');
      if (!id) return sendJson(res, 400, { error: 'Pass id is required' });
      const passes = await readPasses();
      const next = passes.filter((p) => p.id !== id);
      await writePasses(next);
      return sendJson(res, 200, { passes: next });
    }

    return sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }
};
