/**
 * Smoke + screenshots for v1.7.1 UCL multi-source + Safe/Medium defaults.
 * Run: npx electron scripts/shot-ucl-safe-medium.js
 */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const Store = require('electron-store');
const os = require('os');

const OUT =
  process.env.SHOT_DIR ||
  path.join(
    'C:\\Users\\pc\\AppData\\Local\\Cursor\\AgentStores\\cursor_agent_stores\\bc-a7bc8b70-8e79-4e3f-8e52-ce3dcf0c2607\\files\\media'
  );

function loadLiveKeys() {
  try {
    const userData = path.join(os.homedir(), 'AppData', 'Roaming', 'bet-analytics');
    const cfgPath = path.join(userData, 'bet-analytics-config.json');
    if (!fs.existsSync(cfgPath)) return { highlightly: '', oddsApi: '', pandascore: '' };
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    const keys = raw.apiKeys || {};
    return {
      highlightly: keys.highlightly || '',
      oddsApi: keys.oddsApi || '',
      pandascore: keys.pandascore || ''
    };
  } catch {
    return { highlightly: '', oddsApi: '', pandascore: '' };
  }
}

function loadLivePrefs() {
  try {
    const cfgPath = path.join(
      os.homedir(),
      'AppData',
      'Roaming',
      'bet-analytics',
      'bet-analytics-config.json'
    );
    if (!fs.existsSync(cfgPath)) return { suggestedBand: 'safe', cartMinProb: 0.65, riskLevel: 1 };
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    return raw.prefs || { suggestedBand: 'safe', cartMinProb: 0.65, riskLevel: 1 };
  } catch {
    return { suggestedBand: 'safe', cartMinProb: 0.65, riskLevel: 1 };
  }
}

const liveKeys = loadLiveKeys();
const livePrefs = loadLivePrefs();
const storeCwd = path.join(app.getPath('temp'), `bet-analytics-ucl171-shot-${Date.now()}`);
fs.mkdirSync(storeCwd, { recursive: true });
const store = new Store({
  name: 'bet-analytics-ucl171-shot',
  cwd: storeCwd,
  defaults: {
    profile: { displayName: 'Reha', homeCountry: 'Turkey' },
    apiKeys: liveKeys,
    coupon: [],
    history: [],
    locale: 'tr',
    theme: 'retro',
    prefs: livePrefs,
    cacheMeta: {}
  }
});
store.set('apiKeys', liveKeys);
store.set('prefs', {
  suggestedBand: 'safe',
  cartMinProb: 0.65,
  riskLevel: 1
});

async function capture(win, name) {
  const img = await win.webContents.capturePage();
  const file = path.join(OUT, `${name}.png`);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(file, img.toPNG());
  console.log('SHOT', file, img.getSize());
  return file;
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function runInPage(win, fn, ...args) {
  return win.webContents.executeJavaScript(`(${fn}).apply(null, ${JSON.stringify(args)})`, true);
}

app.whenReady().then(async () => {
  const { registerIpc } = require('../src/main/ipc');
  const { getTodayMatches } = require('../src/services/matches');
  const { getCatalog } = require('../src/data/catalog');
  registerIpc(ipcMain, store);

  const report = {
    version: require('../package.json').version,
    hasHighlightly: Boolean(liveKeys.highlightly),
    hasOddsApi: Boolean(liveKeys.oddsApi),
    prefs: store.get('prefs'),
    catalogEurope: null,
    ucl: null
  };

  const catalog = getCatalog({
    hasHighlightly: Boolean(liveKeys.highlightly),
    hasOddsApi: Boolean(liveKeys.oddsApi),
    hasPandascore: Boolean(liveKeys.pandascore),
    locale: 'tr'
  });
  const eu = catalog.sports[0].countries.find((c) => c.id === 'europe-football');
  report.catalogEurope = {
    unlocked: eu?.unlocked,
    keyFree: eu?.keyFree,
    leagueUnlocked: eu?.leagues?.[0]?.unlocked
  };

  report.ucl = await getTodayMatches('uefa-ucl', liveKeys, { dayOffset: 0 });
  report.uclSummary = {
    ok: report.ucl.ok,
    locked: report.ucl.locked,
    source: report.ucl.source,
    n: (report.ucl.matches || []).length,
    day: report.ucl.day,
    error: report.ucl.error || null,
    sample: (report.ucl.matches || []).slice(0, 8).map((m) => ({
      home: m.home,
      away: m.away,
      kickoff: m.kickoff,
      provider: m.provider
    }))
  };

  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    show: true,
    webPreferences: {
      preload: path.join(__dirname, '..', 'src', 'main', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  await win.loadFile(path.join(__dirname, '..', 'src', 'renderer', 'index.html'));
  await sleep(2500);

  // Navigate Football → Avrupa → Şampiyonlar Ligi
  await runInPage(win, async () => {
    const clickText = async (sel, re) => {
      const nodes = [...document.querySelectorAll(sel)];
      const el = nodes.find((n) => re.test(n.textContent || ''));
      if (el) {
        el.click();
        return true;
      }
      return false;
    };
    await clickText('.choice, .sport-card, button.choice', /Futbol|Football/i);
    await new Promise((r) => setTimeout(r, 600));
    await clickText('.choice, button.choice', /Avrupa|Europe/i);
    await new Promise((r) => setTimeout(r, 600));
    await clickText('.choice, button.choice', /Şampiyonlar|Champions/i);
    await new Promise((r) => setTimeout(r, 2500));
    return document.getElementById('match-list')?.innerText?.slice(0, 500) || '';
  });
  await sleep(1500);
  await capture(win, 'bet-analytics-ucl-access-fix');

  // Suggested Safe/Medium defaults
  await runInPage(win, async () => {
    document.querySelector('.nav-btn[data-view="suggested"]')?.click();
    await new Promise((r) => setTimeout(r, 2000));
    return {
      band: window.__state?.suggestedBand,
      active: document.querySelector('.suggested-seg.active')?.innerText?.slice(0, 80) || null
    };
  });
  await sleep(2500);
  await capture(win, 'bet-analytics-safe-medium-default');

  // Setup honesty for Odds
  await runInPage(win, () => {
    document.querySelector('.nav-btn[data-view="setup"]')?.click();
  });
  await sleep(2000);
  await capture(win, 'bet-analytics-setup-odds-status');

  const reportPath = path.join(OUT, '..', 'internal', 'bet-analytics-ucl-safe-medium-smoke.json');
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(
    reportPath,
    JSON.stringify(
      {
        ...report,
        ucl: report.uclSummary,
        shots: [
          'bet-analytics-ucl-access-fix.png',
          'bet-analytics-safe-medium-default.png',
          'bet-analytics-setup-odds-status.png'
        ]
      },
      null,
      2
    )
  );
  console.log('REPORT', reportPath);
  console.log('DONE', report.uclSummary);
  app.quit();
}).catch((e) => {
  console.error(e);
  app.quit();
  process.exit(1);
});
