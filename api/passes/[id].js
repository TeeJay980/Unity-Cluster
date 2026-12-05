'use strict';

const { readPasses, writePasses, parseJsonBody, sendJson } = require('../../lib/store');

module.exports = async (req, res) => {
  const id = decodeURIComponent(
    String((req.query && req.query.id) || (req.url || '').split('?')[0].split('/').pop() || '')
  );

  try {
    const passes = await readPasses();
    const idx = passes.findIndex((p) => p.id === id);

    if (req.method === 'PATCH') {
      if (idx === -1) return sendJson(res, 404, { error: 'Pass not found' });
      const patch = await parseJsonBody(req);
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
      if (idx === -1) return sendJson(res, 404, { error: 'Pass not found' });
      const next = passes.filter((p) => p.id !== id);
      await writePasses(next);
      return sendJson(res, 200, { passes: next });
    }

    return sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }
};
