/**
 * Smoke + screenshot for v1.6.1 Highlightly 429 resilience (Premier League path).
 * Uses real keys from the installed app store when present; otherwise verifies
 * bilingual rate-limit UX without inventing fixtures.
 * Run: npx electron scripts/shot-highlightly-429.js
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
    const candidates = [
      path.join(userData, 'bet-analytics-config.json'),
      path.join(userData, 'config.json')
    ];
    for (const cfg of candidates) {
      if (!fs.existsSync(cfg)) continue;
      const raw = JSON.parse(fs.readFileSync(cfg, 'utf8'));
      const keys = raw.apiKeys || {};
      return {
        highlightly: keys.highlightly || '',
        oddsApi: keys.oddsApi || '',
        pandascore: keys.pandascore || ''
      };
    }
    return { highlightly: '', oddsApi: '', pandascore: '' };
  } catch {
    return { highlightly: '', oddsApi: '', pandascore: '' };
  }
}

const liveKeys = loadLiveKeys();
const storeCwd = path.join(app.getPath('temp'), `bet-analytics-hl429-shot-${Date.now()}`);
fs.mkdirSync(storeCwd, { recursive: true });
const store = new Store({
  name: 'bet-analytics-hl429-shot',
  cwd: storeCwd,
  defaults: {
    profile: { displayName: 'Reha', homeCountry: 'Turkey' },
    apiKeys: liveKeys,
    coupon: [],
    history: [],
    locale: 'tr',
    cacheMeta: {}
  }
});
store.set('apiKeys', liveKeys);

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

app.whenReady().then(async () => {
  const { registerIpc } = require('../src/main/ipc');
  const { getTodayMatches } = require('../src/services/matches');
  registerIpc(ipcMain, store);

  const report = {
    hasHighlightly: Boolean(liveKeys.highlightly),
    hasOddsApi: Boolean(liveKeys.oddsApi),
    engPl: null
  };

  try {
    report.engPl = await getTodayMatches('eng-pl', liveKeys);
    console.log(
      'ENG-PL',
      JSON.stringify({
        ok: report.engPl.ok,
        source: report.engPl.source,
        rateLimited: report.engPl.rateLimited,
        n: (report.engPl.matches || []).length,
        error: report.engPl.error || null,
        note: report.engPl.note || null
      })
    );
  } catch (e) {
    report.engPl = { ok: false, error: e.message || String(e) };
    console.error('ENG-PL fetch failed', e);
  }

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
  await sleep(1600);

  const nav = await win.webContents.executeJavaScript(`
    (async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const sports = [...document.querySelectorAll('#sport-grid .choice')];
      const foot = sports.find((b) => /Futbol|Football/i.test(b.textContent)) || sports[0];
      foot.click();
      await sleep(450);
      const countries = [...document.querySelectorAll('#country-grid .choice')];
      const eng = countries.find((b) => /England|İngiltere|Ingiltere/i.test(b.textContent));
      if (!eng) return { ok: false, error: 'England missing' };
      if (eng.disabled || eng.classList.contains('locked')) {
        return { ok: false, locked: true, error: eng.textContent.trim() };
      }
      eng.click();
      await sleep(450);
      const leagues = [...document.querySelectorAll('#league-grid .choice')];
      const pl = leagues.find((b) => /Premier/i.test(b.textContent));
      if (!pl) return { ok: false, error: 'Premier League missing' };
      pl.click();
      await sleep(2200);
      const status = document.getElementById('match-status')?.textContent || '';
      const rows = document.querySelectorAll('#match-list .match-row').length;
      const empty = document.querySelector('#match-list .empty')?.textContent || '';
      return { ok: true, status, rows, empty };
    })()
  `);
  console.log('UI', JSON.stringify(nav));

  await capture(win, 'bet-analytics-highlightly-429-fix');
  fs.writeFileSync(
    path.join(OUT, '..', 'internal', 'bet-analytics-highlightly-429-smoke.json'),
    JSON.stringify({ report, nav, at: new Date().toISOString() }, null, 2),
    'utf8'
  );

  app.quit();
});
