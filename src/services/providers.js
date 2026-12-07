const https = require('https');
const http = require('http');
const { readCache, writeCache } = require('./cache');

const UA = 'BetAnalyticsDesktop/1.5 (local; Reha PC)';

/** Follow 3xx redirects (NHL /now endpoints return 307). */
function requestJson(url, headers = {}, timeoutMs = 25000, redirectLeft = 4) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? https : http;
    const req = lib.get(
      url,
      {
        headers: { 'User-Agent': UA, Accept: 'application/json', ...headers },
        timeout: timeoutMs
      },
      (res) => {
        const status = res.statusCode || 0;
        if (status >= 300 && status < 400 && res.headers.location && redirectLeft > 0) {
          const next = res.headers.location.startsWith('http')
            ? res.headers.location
            : new URL(res.headers.location, url).href;
          res.resume();
          requestJson(next, headers, timeoutMs, redirectLeft - 1).then(resolve, reject);
          return;
        }
        let body = '';
        res.on('data', (c) => (body += c));
        res.on('end', () => {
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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(headerVal) {
  if (headerVal == null || headerVal === '') return null;
  const raw = Array.isArray(headerVal) ? headerVal[0] : headerVal;
  const asNum = Number(raw);
  if (Number.isFinite(asNum) && asNum >= 0) return Math.min(120000, Math.max(0, asNum * 1000));
  const when = Date.parse(String(raw));
  if (!Number.isNaN(when)) return Math.min(120000, Math.max(0, when - Date.now()));
  return null;
}

/** Process-wide Highlightly cooldown after hard 429 — stops Yenile/ticker spam. */
let highlightlyCooldownUntil = 0;

function noteHighlightlyRateLimit(retryAfterMs) {
  const wait = Math.max(retryAfterMs || 20000, 15000);
  highlightlyCooldownUntil = Math.max(highlightlyCooldownUntil, Date.now() + wait);
}

function highlightlyCooldownRemainingMs() {
  return Math.max(0, highlightlyCooldownUntil - Date.now());
}

/**
 * Highlightly direct host (soccer.highlightly.net / basketball.highlightly.net)
 * needs x-rapidapi-key only. RapidAPI host header is optional and harmless.
 * HTTP 429 → exponential backoff + Retry-After (when present).
 */
async function highlightlyGet(host, pathAndQuery, apiKey, { maxRetries = 2, respectCooldown = true } = {}) {
  if (!apiKey) return { ok: false, error: 'Highlightly API key not set', locked: true };
  if (respectCooldown) {
    const cool = highlightlyCooldownRemainingMs();
    if (cool > 0) {
      return {
        ok: false,
        error: `Highlightly HTTP 429`,
        status: 429,
        rateLimited: true,
        retryAfterMs: cool
      };
    }
  }

  const url = `https://${host}${pathAndQuery}`;
  let last429 = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const res = await requestJson(url, {
      'x-rapidapi-key': apiKey,
      'X-API-Key': apiKey
    });

    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        error: res.json?.error || res.json?.message || `Highlightly HTTP ${res.status}`,
        status: res.status
      };
    }
    if (res.status === 400) {
      return {
        ok: false,
        error: res.json?.error || res.json?.message || res.body?.slice?.(0, 200) || `Highlightly HTTP 400`,
        status: 400
      };
    }
    if (res.status === 429) {
      const retryAfterMs =
        parseRetryAfterMs(res.headers?.['retry-after']) ??
        Math.min(60000, 1000 * Math.pow(2, attempt));
      last429 = {
        ok: false,
        error: 'Highlightly HTTP 429',
        status: 429,
        rateLimited: true,
        retryAfterMs
      };
      // Cooldown for OTHER callers; this call continues its own backoff loop.
      noteHighlightlyRateLimit(retryAfterMs);
      if (attempt >= maxRetries) break;
      await sleep(retryAfterMs);
      continue;
    }
    if (res.status < 200 || res.status >= 300) {
      return {
        ok: false,
        error: `Highlightly HTTP ${res.status}`,
        status: res.status,
        body: res.body?.slice?.(0, 200)
      };
    }
    return { ok: true, data: res.json };
  }

  return (
    last429 || {
      ok: false,
      error: 'Highlightly HTTP 429',
      status: 429,
      rateLimited: true
    }
  );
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

/** PandaScore free fixtures — Authorization: Bearer or ?token= */
async function pandascoreGet(pathAndQuery, apiKey) {
  if (!apiKey) return { ok: false, error: 'PandaScore API token not set', locked: true };
  const sep = pathAndQuery.includes('?') ? '&' : '?';
  const url = `https://api.pandascore.co${pathAndQuery}${sep}token=${encodeURIComponent(apiKey)}`;
  const res = await requestJson(url, {
    Authorization: `Bearer ${apiKey}`,
    Accept: 'application/json'
  });
  if (res.status === 401 || res.status === 403) {
    return {
      ok: false,
      error: res.json?.error || res.json?.message || `PandaScore HTTP ${res.status}`,
      status: res.status
    };
  }
  if (res.status < 200 || res.status >= 300) {
    return { ok: false, error: `PandaScore HTTP ${res.status}`, status: res.status, body: res.body?.slice?.(0, 200) };
  }
  return { ok: true, data: res.json };
}

async function testHighlightly(apiKey) {
  if (!apiKey) return { ok: false, message: 'Paste a Highlightly key first.' };
  try {
    const day = todayIso();
    const q = `/matches?leagueName=${encodeURIComponent('Premier League')}&date=${day}&timezone=${encodeURIComponent('Europe/Istanbul')}&limit=5`;
    const res = await highlightlyGet('soccer.highlightly.net', q, apiKey);
    if (res.ok) return { ok: true, message: 'Highlightly key works (soccer matches + leagueName filter).' };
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

async function testPandascore(apiKey) {
  if (!apiKey) return { ok: false, message: 'Paste a PandaScore token first.' };
  try {
    const res = await pandascoreGet('/csgo/matches/upcoming?per_page=5', apiKey);
    if (res.ok) {
      const n = Array.isArray(res.data) ? res.data.length : 0;
      return { ok: true, message: `PandaScore token works (${n} upcoming CS matches sampled).` };
    }
    return { ok: false, message: res.error || 'PandaScore test failed.' };
  } catch (e) {
    return { ok: false, message: e.message || String(e) };
  }
}

/** Calendar YYYY-MM-DD in Europe/Istanbul (never invents fixtures). */
function istanbulYmd(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Istanbul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(date);
  } catch {
    const d = date instanceof Date ? date : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}

function todayIso() {
  return dayIsoOffset(0);
}

/** Day 0 = today (Istanbul), Day 1 = tomorrow, Day 2 = day after. */
function dayIsoOffset(offsetDays = 0) {
  const base = istanbulYmd(new Date());
  const [y, m, d] = base.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d + Number(offsetDays || 0));
  const dd = new Date(utc);
  return `${dd.getUTCFullYear()}-${String(dd.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dd.getUTCDate()
  ).padStart(2, '0')}`;
}

/** Short month labels for day tabs (Europe/Istanbul). */
function formatDayTabLabel(dayIso, locale = 'tr', offset = 0) {
  const [y, m, d] = String(dayIso).split('-').map(Number);
  const monthsTr = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const mon = locale === 'en' ? monthsEn[m - 1] : monthsTr[m - 1];
  const dayNum = d;
  if (locale === 'en') {
    if (offset === 0) return `Today · ${dayNum} ${mon}`;
    if (offset === 1) return `Tomorrow · ${dayNum} ${mon}`;
    return `Day after · ${dayNum} ${mon}`;
  }
  if (offset === 0) return `Bugün · ${dayNum} ${mon}`;
  if (offset === 1) return `Yarın · ${dayNum} ${mon}`;
  return `Öbür gün · ${dayNum} ${mon}`;
}

function rollingDaySegments(locale = 'tr') {
  return [0, 1, 2].map((offset) => {
    const day = dayIsoOffset(offset);
    return {
      offset,
      day,
      label: formatDayTabLabel(day, locale, offset)
    };
  });
}

function seasonYearForOpenLiga() {
  const now = new Date();
  const y = now.getFullYear();
  const month = now.getMonth();
  if (month >= 6) return y;
  return y - 1;
}

/**
 * NHL Web API (api-web.nhle.com) — free, no key, reachable from Turkey.
 * Personal/hobby use; never invents scores.
 */
async function nhlGet(pathPart, { cacheKey, maxAgeMs = 15 * 60 * 1000 } = {}) {
  if (cacheKey) {
    const hit = readCache(cacheKey, maxAgeMs);
    if (hit) return { ok: true, data: hit, cached: true };
  }
  const path = String(pathPart || '').replace(/^\//, '');
  const url = `https://api-web.nhle.com/v1/${path}`;
  const res = await requestJson(url);
  if (res.status < 200 || res.status >= 300 || !res.json) {
    return { ok: false, error: `NHL API HTTP ${res.status}`, status: res.status };
  }
  if (cacheKey) writeCache(cacheKey, res.json);
  return { ok: true, data: res.json, cached: false };
}

module.exports = {
  requestJson,
  openLigaGet,
  highlightlyGet,
  oddsApiGet,
  pandascoreGet,
  nhlGet,
  testHighlightly,
  testOddsApi,
  testPandascore,
  todayIso,
  dayIsoOffset,
  istanbulYmd,
  formatDayTabLabel,
  rollingDaySegments,
  seasonYearForOpenLiga,
  highlightlyCooldownRemainingMs,
  noteHighlightlyRateLimit,
  parseRetryAfterMs
};
