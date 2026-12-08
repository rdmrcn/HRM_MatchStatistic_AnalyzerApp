const path = require('path');
const { app, shell } = require('electron');
const { getCatalog, highlightlyUnlockProbeShape } = require('../data/catalog');
const { getTodayMatches, matchHasStarted } = require('../services/matches');
const { analyzeMatch } = require('../services/analysis');
const { buildSuggestedToday } = require('../services/suggested');
const { testHighlightly, testOddsApi, testPandascore, rollingDaySegments } = require('../services/providers');
const {
  createHistoryEntry,
  settleAll,
  manualSettleEntry,
  computeTrustStats,
  playableLegs,
  comboOdds
} = require('../services/history');
const { buildLiveTicker, resolveTickerMatch } = require('../services/ticker');

const THEMES = new Set(['original', 'retro', 'mackolik', 'nesine']);

function normalizeTheme(theme) {
  const t = String(theme || 'original').toLowerCase();
  return THEMES.has(t) ? t : 'original';
}

/** Always prefer package.json — `electron scripts/...` makes app.getVersion() return Electron’s version. */
function readPackageVersion() {
  try {
    const pkg = require(path.join(__dirname, '..', '..', 'package.json'));
    if (pkg?.version) return String(pkg.version);
  } catch {
    /* ignore */
  }
  try {
    return app.getVersion() || '1.7.0';
  } catch {
    return '1.7.0';
  }
}

function maskKey(key) {
  if (!key) return '';
  if (key.length <= 8) return '••••';
  return `${key.slice(0, 4)}…${key.slice(-4)}`;
}

function getLocale(store) {
  const loc = store.get('locale') || 'tr';
  return loc === 'en' ? 'en' : 'tr';
}

function pruneCouponIfStarted(store) {
  const coupon = store.get('coupon') || [];
  if (!coupon.length) return { coupon, cleared: false, reason: null };
  const anyStarted = coupon.some((b) => matchHasStarted({ kickoff: b.kickoff, started: b.started, finished: b.finished, notStarted: b.notStarted }));
  if (anyStarted) {
    store.set('coupon', []);
    return { coupon: [], cleared: true, reason: 'started' };
  }
  return { coupon, cleared: false, reason: null };
}

function registerIpc(ipcMain, store) {
  ipcMain.handle('locale:get', () => getLocale(store));
  ipcMain.handle('locale:set', (_e, locale) => {
    const loc = locale === 'en' ? 'en' : 'tr';
    store.set('locale', loc);
    return loc;
  });

  ipcMain.handle('theme:get', () => normalizeTheme(store.get('theme')));
  ipcMain.handle('theme:set', (_e, theme) => {
    const next = normalizeTheme(theme);
    store.set('theme', next);
    return next;
  });

  ipcMain.handle('app:version', () => readPackageVersion());

  ipcMain.handle('prefs:get', () => {
    const prefs = store.get('prefs') || {};
    const band = prefs.suggestedBand === 'medium' ? 'medium' : 'safe';
    const cartMinProb =
      prefs.cartMinProb === null
        ? null
        : Number(prefs.cartMinProb) === 0.52
          ? 0.52
          : 0.65;
    const riskLevel = Number(prefs.riskLevel) === 2 ? 2 : 1;
    return { suggestedBand: band, cartMinProb, riskLevel };
  });

  ipcMain.handle('prefs:set', (_e, next = {}) => {
    const cur = store.get('prefs') || {};
    const suggestedBand =
      next.suggestedBand === 'medium' || next.suggestedBand === 'safe'
        ? next.suggestedBand
        : cur.suggestedBand || 'safe';
    let cartMinProb = cur.cartMinProb;
    if (next.cartMinProb === null) cartMinProb = null;
    else if (next.cartMinProb === 0.52 || next.cartMinProb === 'moderate') cartMinProb = 0.52;
    else if (next.cartMinProb === 0.65 || next.cartMinProb === 'safe') cartMinProb = 0.65;
    else if (cartMinProb !== null && cartMinProb !== 0.52) cartMinProb = 0.65;
    const riskLevel =
      next.riskLevel === 2 || next.riskLevel === 1 ? Number(next.riskLevel) : cur.riskLevel || 1;
    const prefs = { suggestedBand, cartMinProb, riskLevel };
    store.set('prefs', prefs);
    return prefs;
  });

  ipcMain.handle('days:segments', () => rollingDaySegments(getLocale(store)));

  ipcMain.handle('profile:get', () => store.get('profile'));
  ipcMain.handle('profile:save', (_e, profile) => {
    store.set('profile', profile);
    return store.get('profile');
  });

  ipcMain.handle('keys:get', () => {
    const keys = store.get('apiKeys') || {};
    return {
      highlightly: keys.highlightly || '',
      oddsApi: keys.oddsApi || '',
      pandascore: keys.pandascore || '',
      highlightlyMasked: maskKey(keys.highlightly),
      oddsApiMasked: maskKey(keys.oddsApi),
      pandascoreMasked: maskKey(keys.pandascore),
      hasHighlightly: Boolean(keys.highlightly),
      hasOddsApi: Boolean(keys.oddsApi),
      hasPandascore: Boolean(keys.pandascore)
    };
  });

  ipcMain.handle('keys:save', (_e, keys) => {
    const current = store.get('apiKeys') || {};
    store.set('apiKeys', {
      highlightly:
        keys.highlightly !== undefined ? String(keys.highlightly || '').trim() : current.highlightly || '',
      oddsApi: keys.oddsApi !== undefined ? String(keys.oddsApi || '').trim() : current.oddsApi || '',
      pandascore:
        keys.pandascore !== undefined ? String(keys.pandascore || '').trim() : current.pandascore || ''
    });
    return true;
  });

  ipcMain.handle('keys:testHighlightly', async () => {
    const key = (store.get('apiKeys') || {}).highlightly;
    return testHighlightly(key);
  });

  ipcMain.handle('keys:testOddsApi', async () => {
    const key = (store.get('apiKeys') || {}).oddsApi;
    return testOddsApi(key);
  });

  ipcMain.handle('keys:testPandascore', async () => {
    const key = (store.get('apiKeys') || {}).pandascore;
    return testPandascore(key);
  });

  ipcMain.handle('catalog:get', () => {
    const keys = store.get('apiKeys') || {};
    return getCatalog({
      hasHighlightly: Boolean(keys.highlightly),
      hasOddsApi: Boolean(keys.oddsApi),
      hasPandascore: Boolean(keys.pandascore),
      locale: getLocale(store)
    });
  });

  ipcMain.handle('matches:today', async (_e, leagueId, opts = {}) => {
    const keys = store.get('apiKeys') || {};
    const dayOffset = Number.isFinite(Number(opts?.dayOffset)) ? Number(opts.dayOffset) : 0;
    return getTodayMatches(leagueId, keys, { dayOffset });
  });

  ipcMain.handle('match:analyze', async (_e, payload) => {
    const keys = store.get('apiKeys') || {};
    return analyzeMatch(payload, keys, store, getLocale(store));
  });

  ipcMain.handle('suggested:today', async (_e, opts = {}) => {
    const keys = store.get('apiKeys') || {};
    return buildSuggestedToday(keys, getLocale(store), opts || {});
  });

  ipcMain.handle('coupon:get', () => {
    const result = pruneCouponIfStarted(store);
    return { legs: result.coupon, cleared: result.cleared, reason: result.reason };
  });

  ipcMain.handle('coupon:add', (_e, bet) => {
    pruneCouponIfStarted(store);
    if (matchHasStarted({ kickoff: bet.kickoff, started: bet.started, finished: bet.finished, notStarted: bet.notStarted })) {
      return { ok: false, error: 'started', legs: store.get('coupon') || [] };
    }
    const coupon = store.get('coupon') || [];
    const id = `${bet.matchId}:${bet.market}:${bet.selection}`;
    if (!coupon.find((b) => b.id === id)) {
      const cartOdds = bet.cartOdds != null ? bet.cartOdds : bet.oddsDisplay != null ? bet.oddsDisplay : bet.modelFairOdds;
      coupon.push({
        ...bet,
        id,
        cartOdds,
        addedAt: new Date().toISOString()
      });
      store.set('coupon', coupon);
    }
    return { ok: true, legs: store.get('coupon') || [] };
  });

  ipcMain.handle('coupon:remove', (_e, id) => {
    const coupon = (store.get('coupon') || []).filter((b) => b.id !== id);
    store.set('coupon', coupon);
    return { ok: true, legs: coupon };
  });

  ipcMain.handle('coupon:clear', () => {
    store.set('coupon', []);
    return { ok: true, legs: [] };
  });

  ipcMain.handle('coupon:prune', () => {
    const result = pruneCouponIfStarted(store);
    return { legs: result.coupon, cleared: result.cleared, reason: result.reason };
  });

  ipcMain.handle('history:list', async () => {
    const keys = store.get('apiKeys') || {};
    const current = store.get('history') || [];
    const { history, changed } = await settleAll(current, keys);
    if (changed) store.set('history', history);
    return {
      entries: history,
      stats: computeTrustStats(history),
      changed
    };
  });

  ipcMain.handle('history:preview', () => {
    pruneCouponIfStarted(store);
    const coupon = store.get('coupon') || [];
    const legs = playableLegs(coupon);
    const odds = comboOdds(legs);
    return { legs, totalOdds: odds, count: legs.length };
  });

  ipcMain.handle('history:play', (_e, payload = {}) => {
    pruneCouponIfStarted(store);
    const coupon = store.get('coupon') || [];
    const result = createHistoryEntry({
      legs: coupon,
      stake: payload.stake,
      riskLevel: payload.riskLevel
    });
    if (!result.ok) return result;
    const history = store.get('history') || [];
    history.unshift(result.entry);
    store.set('history', history);
    return {
      ok: true,
      entry: result.entry,
      entries: history,
      stats: computeTrustStats(history)
    };
  });

  ipcMain.handle('history:settle', async () => {
    const keys = store.get('apiKeys') || {};
    const current = store.get('history') || [];
    const { history, changed } = await settleAll(current, keys);
    if (changed) store.set('history', history);
    return { entries: history, stats: computeTrustStats(history), changed };
  });

  ipcMain.handle('history:manualSettle', (_e, payload = {}) => {
    const history = store.get('history') || [];
    const idx = history.findIndex((e) => e.id === payload.id);
    if (idx < 0) return { ok: false, error: 'not_found' };
    const result = manualSettleEntry(history[idx], payload.outcome, payload.note);
    if (!result.ok) return result;
    history[idx] = result.entry;
    store.set('history', history);
    return { ok: true, entry: result.entry, entries: history, stats: computeTrustStats(history) };
  });

  ipcMain.handle('ticker:today', async (_e, opts = {}) => {
    const keys = store.get('apiKeys') || {};
    const dayOffset = Number.isFinite(Number(opts?.dayOffset)) ? Number(opts.dayOffset) : 0;
    return buildLiveTicker(keys, getLocale(store), { dayOffset });
  });

  ipcMain.handle('ticker:resolve', (_e, item) => resolveTickerMatch(item));

  ipcMain.handle('unlock:probe', (_e, leagueId) => highlightlyUnlockProbeShape(leagueId || 'eng-pl'));

  ipcMain.handle('shell:open', async (_e, url) => {
    await shell.openExternal(url);
    return true;
  });
}

module.exports = { registerIpc, pruneCouponIfStarted };
