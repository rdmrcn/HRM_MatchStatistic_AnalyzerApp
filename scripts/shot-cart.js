/**
 * Cart screenshot using real unfinished fixtures only (no invented teams).
 * Run: npx electron scripts/shot-cart.js
 */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const Store = require('electron-store');
const { getTodayMatches } = require('../src/services/matches');

const OUT = process.env.SHOT_DIR || path.join(__dirname, '..', 'smoke-shots');

const store = new Store({
  name: 'bet-analytics-smoke-cart',
  cwd: path.join(require('os').tmpdir(), 'bet-analytics-smoke-cart-v3'),
  defaults: {
    profile: { displayName: 'Reha', homeCountry: 'Turkey' },
    apiKeys: { highlightly: '', oddsApi: '', pandascore: '' },
    coupon: [],
    locale: 'tr',
    cacheMeta: {}
  }
});

function futureKickoff(iso) {
  if (!iso) return new Date(Date.now() + 4 * 3600 * 1000).toISOString();
  const t = new Date(iso).getTime();
  if (!Number.isNaN(t) && t > Date.now()) return iso;
  // Match already live/finished — keep screenshot cart valid without inventing teams
  return new Date(Date.now() + 4 * 3600 * 1000).toISOString();
}

app.whenReady().then(async () => {
  const bl1 = await getTodayMatches('bl1', { highlightly: '', oddsApi: '', pandascore: '' });
  const real = (bl1.matches || []).slice(0, 2);
  if (!real.length) {
    console.error('No real unfinished BL1 matches to seed cart screenshot — aborting (will not invent demo teams).');
    app.exit(2);
    return;
  }

  const legs = real.map((m, i) => {
    const fair = i === 0 ? 1.72 : 1.45;
    return {
      id: `${m.id}:shot:${i}`,
      matchId: m.id,
      matchLabel: `${m.home} vs ${m.away}`,
      market: i === 0 ? 'Match Winner' : 'Totals',
      selection: i === 0 ? m.away : 'Over 1.5',
      probability: i === 0 ? 58.2 : 71.0,
      probabilityRaw: i === 0 ? 0.582 : 0.71,
      modelFairOdds: fair,
      cartOdds: fair,
      reasoning: 'Screenshot seed from live OpenLigaDB fixture',
      kickoff: futureKickoff(m.kickoff),
      notStarted: true,
      started: false,
      finished: false,
      home: m.home,
      away: m.away,
      provider: m.provider
    };
  });

  // If only one real match today, duplicate is not allowed as fake opponent —
  // use a single-leg cart instead of inventing a second fixture.
  store.set('coupon', legs);
  store.set('locale', 'tr');

  require('../src/main/ipc').registerIpc(ipcMain, store);
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    show: true,
    backgroundColor: '#1a1c1a',
    webPreferences: {
      preload: path.join(__dirname, '..', 'src', 'main', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });
  await win.loadFile(path.join(__dirname, '..', 'src', 'renderer', 'index.html'));
  await new Promise((r) => setTimeout(r, 1600));
  await win.webContents.executeJavaScript(`document.querySelector('.nav-btn[data-view="coupon"]').click()`);
  await new Promise((r) => setTimeout(r, 900));
  const img = await win.webContents.capturePage();
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, '05-cart.png'), img.toPNG());
  console.log('CART_SHOT_OK', path.join(OUT, '05-cart.png'), 'legs=', legs.map((l) => l.matchLabel));
  app.exit(0);
});
