/**
 * Shared storage helper for Vercel Serverless Functions (/api/*)
 * Uses Upstash Redis REST API when UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN
 * (or KV_REST_API_URL / KV_REST_API_TOKEN) are configured in Vercel.
 * Falls back to in-memory storage if no database is linked yet.
 */

'use strict';

const PASSES_KEY = 'unity_cluster:passes';
const SETTINGS_KEY = 'unity_cluster:settings';

const DEFAULT_ADMINS = [
  { name: 'Mr. Akpama', username: 'akpama', password: 'Akpama@1928' },
  { name: 'Mr. Jones', username: 'jones', password: 'Jones@1928' },
];

const DEFAULT_SETTINGS = {
  communityName: 'Unity Cluster',
  gateOfficer: 'Main Gatehouse',
  admins: DEFAULT_ADMINS,
};

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
  if (url && token) {
    return { url: url.replace(/\/$/, ''), token };
  }
  return null;
}

function getMemoryStore() {
  if (!globalThis.__UNITY_MEMORY_STORE__) {
    globalThis.__UNITY_MEMORY_STORE__ = {
      passes: [],
      settings: {
        ...DEFAULT_SETTINGS,
        admins: DEFAULT_ADMINS.map((a) => ({ ...a })),
      },
    };
  }
  return globalThis.__UNITY_MEMORY_STORE__;
}

async function redisCommand(config, commandParts) {
  const res = await fetch(config.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commandParts),
  });
  if (!res.ok) {
    throw new Error(`Redis error ${res.status}`);
  }
  const data = await res.json();
  if (data.error) {
    throw new Error(data.error);
  }
  return data.result;
}

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

function prunePasses24h(passes) {
  if (!Array.isArray(passes)) return [];
  const cutoff = Date.now() - TWENTY_FOUR_HOURS_MS;
  return passes.filter((p) => {
    const t = p && p.createdAt ? new Date(p.createdAt).getTime() : NaN;
    return !Number.isNaN(t) && t > cutoff;
  });
}

async function readPasses() {
  const redis = getRedisConfig();
  if (!redis) {
    const mem = getMemoryStore();
    const fresh = prunePasses24h(mem.passes);
    if (fresh.length !== mem.passes.length) mem.passes = fresh;
    return fresh;
  }
  const raw = await redisCommand(redis, ['GET', PASSES_KEY]);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [];
    const fresh = prunePasses24h(list);
    if (fresh.length !== list.length) {
      await writePasses(fresh);
    }
    return fresh;
  } catch {
    return [];
  }
}

async function writePasses(passes) {
  const redis = getRedisConfig();
  if (!redis) {
    getMemoryStore().passes = passes;
    return passes;
  }
  await redisCommand(redis, ['SET', PASSES_KEY, JSON.stringify(passes)]);
  return passes;
}

async function readSettings() {
  const redis = getRedisConfig();
  if (!redis) {
    return getMemoryStore().settings;
  }
  const raw = await redisCommand(redis, ['GET', SETTINGS_KEY]);
  if (!raw) {
    return {
      ...DEFAULT_SETTINGS,
      admins: DEFAULT_ADMINS.map((a) => ({ ...a })),
    };
  }
  try {
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      admins:
        Array.isArray(parsed.admins) && parsed.admins.length > 0
          ? parsed.admins
          : DEFAULT_ADMINS.map((a) => ({ ...a })),
    };
  } catch {
    return {
      ...DEFAULT_SETTINGS,
      admins: DEFAULT_ADMINS.map((a) => ({ ...a })),
    };
  }
}

async function writeSettings(next) {
  const current = await readSettings();
  const admins = (current.admins || DEFAULT_ADMINS).map((a) => ({ ...a }));

  const upd = (next && next.accountUpdate) || null;
  if (upd && upd.currentUsername) {
    const idx = admins.findIndex(
      (a) => a.username.toLowerCase() === String(upd.currentUsername).toLowerCase()
    );
    if (idx !== -1) {
      if (upd.newUsername && String(upd.newUsername).trim().length >= 2) {
        const desired = String(upd.newUsername).trim();
        const conflict = admins.some(
          (a, i) => i !== idx && a.username.toLowerCase() === desired.toLowerCase()
        );
        if (conflict) {
          const err = new Error('That username is already used by another Admin.');
          err.statusCode = 409;
          throw err;
        }
        admins[idx].username = desired;
      }
      if (upd.newPassword && String(upd.newPassword).trim().length > 0) {
        admins[idx].password = String(upd.newPassword);
      }
    }
  } else if (next && next.passwordUpdate && next.passwordUpdate.username && next.passwordUpdate.newPassword) {
    const idx = admins.findIndex(
      (a) => a.username.toLowerCase() === String(next.passwordUpdate.username).toLowerCase()
    );
    if (idx !== -1) {
      admins[idx].password = String(next.passwordUpdate.newPassword);
    }
  }

  const merged = {
    ...current,
    communityName: (next && next.communityName) || current.communityName,
    gateOfficer: (next && next.gateOfficer) || current.gateOfficer,
    admins,
  };

  const redis = getRedisConfig();
  if (!redis) {
    getMemoryStore().settings = merged;
    return merged;
  }
  await redisCommand(redis, ['SET', SETTINGS_KEY, JSON.stringify(merged)]);
  return merged;
}

function sanitizePublicSettings(settings) {
  return {
    communityName: settings.communityName,
    gateOfficer: settings.gateOfficer,
  };
}

async function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    return req.body ? JSON.parse(req.body) : {};
  }
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1024 * 1024) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

module.exports = {
  DEFAULT_ADMINS,
  getRedisConfig,
  readPasses,
  writePasses,
  readSettings,
  writeSettings,
  sanitizePublicSettings,
  parseJsonBody,
  sendJson,
};
