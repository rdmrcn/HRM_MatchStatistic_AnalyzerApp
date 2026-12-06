const { shell } = require('electron');
const { getCatalog } = require('../data/catalog');
const { getTodayMatches } = require('../services/matches');
const { analyzeMatch } = require('../services/analysis');
const { testHighlightly, testOddsApi } = require('../services/providers');

function maskKey(key) {
  if (!key) return '';
  if (key.length <= 8) return '••••';
  return `${key.slice(0, 4)}…${key.slice(-4)}`;
}

function registerIpc(ipcMain, store) {
  ipcMain.handle('profile:get', () => store.get('profile'));
  ipcMain.handle('profile:save', (_e, profile) => {
    store.set('profile', profile);
    return store.get('profile');
  });

  ipcMain.handle('keys:get', () => {
    const keys = store.get('apiKeys');
    return {
      highlightly: keys.highlightly || '',
      oddsApi: keys.oddsApi || '',
      highlightlyMasked: maskKey(keys.highlightly),
      oddsApiMasked: maskKey(keys.oddsApi),
      hasHighlightly: Boolean(keys.highlightly),
      hasOddsApi: Boolean(keys.oddsApi)
    };
  });

  ipcMain.handle('keys:save', (_e, keys) => {
    const current = store.get('apiKeys');
    store.set('apiKeys', {
      highlightly: keys.highlightly !== undefined ? String(keys.highlightly || '').trim() : current.highlightly,
      oddsApi: keys.oddsApi !== undefined ? String(keys.oddsApi || '').trim() : current.oddsApi
    });
    return true;
  });

  ipcMain.handle('keys:testHighlightly', async () => {
    const key = store.get('apiKeys').highlightly;
    return testHighlightly(key);
  });

  ipcMain.handle('keys:testOddsApi', async () => {
    const key = store.get('apiKeys').oddsApi;
    return testOddsApi(key);
  });

  ipcMain.handle('catalog:get', () => {
    const keys = store.get('apiKeys');
    return getCatalog({
      hasHighlightly: Boolean(keys.highlightly),
      hasOddsApi: Boolean(keys.oddsApi)
    });
  });

  ipcMain.handle('matches:today', async (_e, leagueId) => {
    const keys = store.get('apiKeys');
    return getTodayMatches(leagueId, keys, store);
  });

  ipcMain.handle('match:analyze', async (_e, payload) => {
    const keys = store.get('apiKeys');
    return analyzeMatch(payload, keys, store);
  });

  ipcMain.handle('coupon:get', () => store.get('coupon') || []);
  ipcMain.handle('coupon:add', (_e, bet) => {
    const coupon = store.get('coupon') || [];
    const id = `${bet.matchId}:${bet.market}:${bet.selection}`;
    if (!coupon.find((b) => b.id === id)) {
      coupon.push({ ...bet, id, addedAt: new Date().toISOString() });
      store.set('coupon', coupon);
    }
    return store.get('coupon');
  });
  ipcMain.handle('coupon:remove', (_e, id) => {
    const coupon = (store.get('coupon') || []).filter((b) => b.id !== id);
    store.set('coupon', coupon);
    return coupon;
  });
  ipcMain.handle('coupon:clear', () => {
    store.set('coupon', []);
    return [];
  });

  ipcMain.handle('shell:open', async (_e, url) => {
    await shell.openExternal(url);
    return true;
  });
}

module.exports = { registerIpc };
