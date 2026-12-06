const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const Store = require('electron-store');

const OUT = process.env.SHOT_DIR || path.join(__dirname, '..', 'smoke-shots');
const future = (h) => new Date(Date.now() + h * 3600 * 1000).toISOString();

const demoCoupon = [
  {
    id: 'demo:1',
    matchId: 'demo',
    matchLabel: 'SV 07 Elversberg vs VfB Stuttgart',
    market: 'Match Winner',
    selection: 'VfB Stuttgart',
    probability: 58.2,
    probabilityRaw: 0.582,
    modelFairOdds: 1.72,
    cartOdds: 1.72,
    reasoning: 'Form + table lean',
    kickoff: future(3),
    notStarted: true
  },
  {
    id: 'demo:2',
    matchId: 'demo2',
    matchLabel: 'Demo FC vs Sample United',
    market: 'Totals',
    selection: 'Over 1.5',
    probability: 71.0,
    probabilityRaw: 0.71,
    modelFairOdds: 1.41,
    oddsDisplay: 1.45,
    cartOdds: 1.45,
    reasoning: 'Book odds when available',
    kickoff: future(5),
    notStarted: true
  }
];

const store = new Store({
  name: 'bet-analytics-smoke-cart',
  cwd: path.join(require('os').tmpdir(), 'bet-analytics-smoke-cart'),
  defaults: {
    profile: { displayName: 'Reha', homeCountry: 'Turkey' },
    apiKeys: { highlightly: '', oddsApi: '', pandascore: '' },
    coupon: [],
    locale: 'tr',
    cacheMeta: {}
  }
});

app.whenReady().then(async () => {
  store.set('coupon', demoCoupon);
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
  console.log('CART_SHOT_OK', path.join(OUT, '05-cart.png'));
  app.exit(0);
});
