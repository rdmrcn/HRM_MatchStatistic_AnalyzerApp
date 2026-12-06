const https = require('https');
const http = require('http');
const { readCache, writeCache } = require('./cache');

const UA = 'BetAnalyticsDesktop/1.0 (local; Reha PC)';

function requestJson(url, headers = {}, timeoutMs = 25000) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? https : http;
    const req = lib.get(
      url,
      {
        headers: { 'User-Agent': UA, Accept: 'application/json', ...headers },
        timeout: timeoutMs
      },
      (res) => {
        let body = '';
        res.on('data', (c) => (body += c));
        res.on('end', () => {
          const status = res.statusCode || 0;
          let json = null;
          try {
            json = body ? JSON.parse(body) : null;
          } catch {
            json = null;
          }
          resolve({ status, body, json, headers: res.headers });
        });
      }
    );
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timed out'));
    });
    req.on('error', reject);
  });
}

async function openLigaGet(pathPart, { cacheKey, maxAgeMs = 6 * 60 * 60 * 1000 } = {}) {
  if (cacheKey) {
    const hit = readCache(cacheKey, maxAgeMs);
    if (hit) return { ok: true, data: hit, cached: true };
  }
  const url = `https://api.openligadb.de/${pathPart}`;
  const res = await requestJson(url);
  if (res.status !== 200 || !res.json) {
    return { ok: false, error: `OpenLigaDB HTTP ${res.status}`, status: res.status };
  }
  if (cacheKey) writeCache(cacheKey, res.json);
  return { ok: true, data: res.json, cached: false };
}

async function highlightlyGet(host, pathAndQuery, apiKey) {
  if (!apiKey) return { ok: false, error: 'Highlightly API key not set', locked: true };
  const url = `https://${host}${pathAndQuery}`;
  const res = await requestJson(url, {
    'x-rapidapi-key': apiKey,
    'x-rapidapi-host': host,
    'X-API-Key': apiKey
  });
  if (res.status === 401 || res.status === 403) {
    return {
      ok: false,
      error: res.json?.error || res.json?.message || `Highlightly HTTP ${res.status}`,
      status: res.status
    };
  }
  if (res.status < 200 || res.status >= 300) {
    return { ok: false, error: `Highlightly HTTP ${res.status}`, status: res.status, body: res.body?.slice?.(0, 200) };
  }
  return { ok: true, data: res.json };
}

async function oddsApiGet(pathAndQuery, apiKey) {
  if (!apiKey) return { ok: false, error: 'The Odds API key not set', locked: true };
  const sep = pathAndQuery.includes('?') ? '&' : '?';
  const url = `https://api.the-odds-api.com${pathAndQuery}${sep}apiKey=${encodeURIComponent(apiKey)}`;
  const res = await requestJson(url);
  if (res.status === 401 || res.status === 403) {
    return { ok: false, error: res.json?.message || `Odds API HTTP ${res.status}`, status: res.status };
  }
  if (res.status < 200 || res.status >= 300) {
    return { ok: false, error: `Odds API HTTP ${res.status}`, status: res.status };
  }
  return {
    ok: true,
    data: res.json,
    remaining: res.headers['x-requests-remaining'],
    used: res.headers['x-requests-used']
  };
}

async function testHighlightly(apiKey) {
  if (!apiKey) return { ok: false, message: 'Paste a Highlightly key first.' };
  try {
    const res = await highlightlyGet('soccer.highlightly.net', '/matches?date=' + todayIso(), apiKey);
    if (res.ok) return { ok: true, message: 'Highlightly key works (soccer matches endpoint).' };
    return { ok: false, message: res.error || 'Highlightly test failed.' };
  } catch (e) {
    return { ok: false, message: e.message || String(e) };
  }
}

async function testOddsApi(apiKey) {
  if (!apiKey) return { ok: false, message: 'Paste an Odds API key first.' };
  try {
    const res = await oddsApiGet('/v4/sports', apiKey);
    if (res.ok) {
      const n = Array.isArray(res.data) ? res.data.length : 0;
      return {
        ok: true,
        message: `Odds API key works (${n} sports). Remaining credits: ${res.remaining ?? 'n/a'}.`
      };
    }
    return { ok: false, message: res.error || 'Odds API test failed.' };
  } catch (e) {
    return { ok: false, message: e.message || String(e) };
  }
}

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function seasonYearForOpenLiga() {
  // OpenLigaDB season label for German leagues often equals the start year of the season.
  // Around Dec 2026 recon showed season 2026 for BL1 2026/2027.
  const now = new Date();
  const y = now.getFullYear();
  const month = now.getMonth(); // 0-based
  // From July onward use current year as season start; Jan–Jun still previous calendar year's season start in many leagues — but OpenLiga used 2026 in Dec 2026.
  if (month >= 6) return y;
  return y - 1;
}

module.exports = {
  requestJson,
  openLigaGet,
  highlightlyGet,
  oddsApiGet,
  testHighlightly,
  testOddsApi,
  todayIso,
  seasonYearForOpenLiga
};
