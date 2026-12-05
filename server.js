/**
 * Unity Cluster — Optional Zero-Dependency Local Sync Server
 *
 * Run with: node server.js
 * Enables real-time synchronization across different devices (e.g., Admin's
 * phone and Gatemen's tablet) over Wi-Fi / LAN using Server-Sent Events.
 *
 * Note: The website also works completely standalone by opening index.html directly.
 */

'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
const DATA_FILE = path.join(DATA_DIR, 'passes.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');

const DEFAULT_ADMINS = [
  { name: 'Mr. Akpama', username: 'akpama', password: 'Akpama@1928' },
  { name: 'Mr. Jones', username: 'jones', password: 'Jones@1928' },
];

const DEFAULT_SETTINGS = {
  communityName: 'Unity Cluster',
  gateOfficer: 'Main Gatehouse',
  admins: DEFAULT_ADMINS,
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

const sseClients = new Set();

function ensureStorage() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, '[]', 'utf8');
  }
  if (!fs.existsSync(SETTINGS_FILE)) {
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(DEFAULT_SETTINGS, null, 2), 'utf8');
  }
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

function readPasses() {
  ensureStorage();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [];
    const fresh = prunePasses24h(list);
    if (fresh.length !== list.length) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(fresh, null, 2), 'utf8');
    }
    return fresh;
  } catch {
    return [];
  }
}

function writePasses(passes) {
  ensureStorage();
  fs.writeFileSync(DATA_FILE, JSON.stringify(passes, null, 2), 'utf8');
  broadcastPasses(passes);
}

function readSettings() {
  ensureStorage();
  try {
    const raw = fs.readFileSync(SETTINGS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      admins: Array.isArray(parsed.admins) && parsed.admins.length > 0 ? parsed.admins : DEFAULT_ADMINS,
    };
  } catch {
    return { ...DEFAULT_SETTINGS, admins: DEFAULT_ADMINS.map((a) => ({ ...a })) };
  }
}

function writeSettings(next) {
  ensureStorage();
  const current = readSettings();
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
  } else if (next.passwordUpdate && next.passwordUpdate.username && next.passwordUpdate.newPassword) {
    const idx = admins.findIndex(
      (a) => a.username.toLowerCase() === String(next.passwordUpdate.username).toLowerCase()
    );
    if (idx !== -1) {
      admins[idx].password = String(next.passwordUpdate.newPassword);
    }
  }

  const merged = {
    ...current,
    communityName: next.communityName || current.communityName,
    gateOfficer: next.gateOfficer || current.gateOfficer,
    admins,
  };
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(merged, null, 2), 'utf8');
  return merged;
}

function sanitizePublicSettings(settings) {
  return {
    communityName: settings.communityName,
    gateOfficer: settings.gateOfficer,
  };
}

function broadcastPasses(passes) {
  const payload = `data: ${JSON.stringify({ passes })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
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

function serveStaticFile(reqPath, res) {
  const safePath = reqPath === '/' ? '/index.html' : reqPath;
  const resolved = path.resolve(ROOT_DIR, `.${safePath}`);
  if (!resolved.startsWith(ROOT_DIR + path.sep) && resolved !== path.join(ROOT_DIR, 'index.html')) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(resolved, (err, content) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = reqUrl.pathname;

  if (pathname === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, mode: 'server', persistent: true, sse: true });
  }

  if (pathname === '/api/auth' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const settings = readSettings();
      const enteredUser = String(body.username || '').trim().toLowerCase();
      const enteredPass = String(body.password || '');
      const matched = (settings.admins || DEFAULT_ADMINS).find(
        (a) => a.username.toLowerCase() === enteredUser && a.password === enteredPass
      );
      if (matched) {
        return sendJson(res, 200, { ok: true, admin: { name: matched.name, username: matched.username } });
      }
      return sendJson(res, 200, { ok: false });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === '/api/settings' && req.method === 'GET') {
    return sendJson(res, 200, { settings: sanitizePublicSettings(readSettings()) });
  }

  if (pathname === '/api/settings' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const saved = writeSettings(body || {});
      return sendJson(res, 200, { settings: sanitizePublicSettings(saved) });
    } catch (err) {
      return sendJson(res, err.statusCode || 400, { error: err.message });
    }
  }

  if (pathname === '/api/events' && req.method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    res.write(`data: ${JSON.stringify({ passes: readPasses() })}\n\n`);
    sseClients.add(res);
    req.on('close', () => sseClients.delete(res));
    return;
  }

  if (pathname === '/api/passes' && req.method === 'GET') {
    return sendJson(res, 200, { passes: readPasses() });
  }

  if (pathname === '/api/passes' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      if (!body || !body.visitorName || !body.visitorPhone || !body.code) {
        return sendJson(res, 400, { error: 'visitorName, visitorPhone, and code are required' });
      }
      const passes = readPasses();
      passes.unshift(body);
      writePasses(passes);
      return sendJson(res, 201, { created: body, passes });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === '/api/passes' && req.method === 'PATCH') {
    try {
      const body = await readJsonBody(req);
      const id = body && body.id;
      const patch = (body && body.patch) || body || {};
      if (!id) return sendJson(res, 400, { error: 'Pass id is required' });

      const passes = readPasses();
      const idx = passes.findIndex((p) => p.id === id);
      if (idx === -1) {
        if (body.fallbackPass && body.fallbackPass.id === id) {
          const merged = { ...body.fallbackPass, ...patch };
          passes.unshift(merged);
          writePasses(passes);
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
      writePasses(passes);
      return sendJson(res, 200, { updated: passes[idx], passes });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === '/api/passes' && req.method === 'DELETE') {
    const id = reqUrl.searchParams.get('id');
    if (!id) return sendJson(res, 400, { error: 'Pass id is required' });
    const passes = readPasses();
    const next = passes.filter((p) => p.id !== id);
    writePasses(next);
    return sendJson(res, 200, { passes: next });
  }

  if (pathname === '/api/passes/import' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      if (!Array.isArray(body.passes)) {
        return sendJson(res, 400, { error: 'passes array is required' });
      }
      writePasses(body.passes);
      return sendJson(res, 200, { passes: body.passes });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname.startsWith('/api/passes/')) {
    const id = decodeURIComponent(pathname.slice('/api/passes/'.length));
    const passes = readPasses();
    const idx = passes.findIndex((p) => p.id === id);

    if (req.method === 'PATCH') {
      if (idx === -1) return sendJson(res, 404, { error: 'Pass not found' });
      try {
        const patch = await readJsonBody(req);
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
        writePasses(passes);
        return sendJson(res, 200, { updated: passes[idx], passes });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    if (req.method === 'DELETE') {
      if (idx === -1) return sendJson(res, 404, { error: 'Pass not found' });
      const next = passes.filter((p) => p.id !== id);
      writePasses(next);
      return sendJson(res, 200, { passes: next });
    }
  }

  if (req.method === 'GET') {
    return serveStaticFile(pathname, res);
  }

  res.writeHead(405);
  res.end('Method not allowed');
});

function getLocalLanIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return null;
}

ensureStorage();
server.listen(PORT, '0.0.0.0', () => {
  const lanIp = getLocalLanIp();
  console.log('\nUnity Cluster Gatehouse Server is running:');
  console.log(`  Gatemen Desk (Open Access): http://localhost:${PORT}/#gatemen`);
  console.log(`  Admin Portal (Protected):   http://localhost:${PORT}/#admin`);
  if (lanIp) {
    console.log(`  LAN (Other Devices):        http://${lanIp}:${PORT}/`);
  }
  console.log('');
});
