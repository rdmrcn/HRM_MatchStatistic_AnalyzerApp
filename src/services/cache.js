const fs = require('fs');
const path = require('path');
const { app } = require('electron');

function cacheDir() {
  const dir = path.join(app.getPath('userData'), 'cache');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function cachePath(key) {
  const safe = String(key).replace(/[^a-zA-Z0-9._-]/g, '_');
  return path.join(cacheDir(), `${safe}.json`);
}

function readCache(key, maxAgeMs) {
  try {
    const p = cachePath(key);
    if (!fs.existsSync(p)) return null;
    const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
    if (maxAgeMs && Date.now() - raw.savedAt > maxAgeMs) return null;
    return raw.data;
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  try {
    fs.writeFileSync(cachePath(key), JSON.stringify({ savedAt: Date.now(), data }), 'utf8');
  } catch {
    // ignore cache write failures
  }
}

module.exports = { readCache, writeCache, cacheDir };
