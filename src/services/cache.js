const fs = require('fs');
const path = require('path');
const os = require('os');

function resolveUserDataDir() {
  try {
    // eslint-disable-next-line global-require
    const { app } = require('electron');
    if (app && typeof app.getPath === 'function') {
      try {
        return app.getPath('userData');
      } catch {
        /* app not ready */
      }
    }
  } catch {
    /* not running under Electron */
  }
  return path.join(os.homedir(), 'AppData', 'Roaming', 'bet-analytics');
}

function cacheDir() {
  const dir = path.join(resolveUserDataDir(), 'Cache');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function cachePath(key) {
  const safe = String(key).replace(/[^a-zA-Z0-9._-]/g, '_');
  return path.join(cacheDir(), `${safe}.json`);
}

function readCacheEntry(key) {
  try {
    const p = cachePath(key);
    if (!fs.existsSync(p)) return null;
    const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
    if (!raw || typeof raw !== 'object') return null;
    return { data: raw.data, savedAt: raw.savedAt || 0 };
  } catch {
    return null;
  }
}

function readCache(key, maxAgeMs) {
  const entry = readCacheEntry(key);
  if (!entry) return null;
  if (maxAgeMs && Date.now() - entry.savedAt > maxAgeMs) return null;
  return entry.data;
}

/** Prefer fresh; if expired, still return data when within staleMaxAgeMs (e.g. after 429). */
function readCacheFreshOrStale(key, maxAgeMs, staleMaxAgeMs) {
  const entry = readCacheEntry(key);
  if (!entry) return null;
  const age = Date.now() - entry.savedAt;
  if (maxAgeMs && age <= maxAgeMs) {
    return { data: entry.data, cached: true, stale: false, ageMs: age, savedAt: entry.savedAt };
  }
  if (staleMaxAgeMs && age <= staleMaxAgeMs) {
    return { data: entry.data, cached: true, stale: true, ageMs: age, savedAt: entry.savedAt };
  }
  return null;
}

function writeCache(key, data) {
  try {
    fs.writeFileSync(cachePath(key), JSON.stringify({ savedAt: Date.now(), data }), 'utf8');
  } catch {
    // ignore cache write failures
  }
}

module.exports = { readCache, readCacheEntry, readCacheFreshOrStale, writeCache, cacheDir };
