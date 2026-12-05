'use strict';

const { getRedisConfig, sendJson } = require('../lib/store');

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }
  const hasRedis = Boolean(getRedisConfig());
  return sendJson(res, 200, {
    ok: true,
    mode: hasRedis ? 'redis' : 'memory',
    persistent: hasRedis,
    sse: false,
  });
};
