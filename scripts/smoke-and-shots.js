/**
 * Headless-ish smoke: load German BL1 matches, analyze first match, capture UI screenshots.
 * Run: npx electron scripts/smoke-and-shots.js
 */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const Store = require('electron-store');

const OUT = process.env.SHOT_DIR || path.join(__dirname, '..', 'smoke-shots');
const store = new Store({
  name: 'bet-analytics-smoke',
  cwd: path.join(app.getPath('temp'), 'bet-analytics-smoke'),
  defaults: {
    profile: { displayName: 'Smoke Tester', homeCountry: 'Germany' },
    apiKeys: { highlightly: '', oddsApi: '' },
    coupon: [],
    cacheMeta: {}
  }
});

async function capture(win, name) {
  const img = await win.webContents.capturePage();
  const file = path.join(OUT, `${name}.png`);
  fs.writeFileSync(file, img.toPNG());
  console.log('SHOT', file, img.getSize());
  return file;
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { registerIpc } = require('../src/main/ipc');
  registerIpc(ipcMain, store);

  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    show: true,
    backgroundColor: '#0b1220',
    webPreferences: {
      preload: path.join(__dirname, '..', 'src', 'main', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  await win.loadFile(path.join(__dirname, '..', 'src', 'renderer', 'index.html'));
  await sleep(1500);
  await capture(win, '01-sport-select');

  // Drive UI through German key-free path
  const result = await win.webContents.executeJavaScript(`
    (async () => {
      const report = { steps: [] };
      try {
        // Football
        document.querySelector('#sport-grid .choice').click();
        await new Promise(r => setTimeout(r, 400));
        report.steps.push('sport');

        // Germany should be first unlocked football country
        const countries = [...document.querySelectorAll('#country-grid .choice')];
        const ger = countries.find(b => b.textContent.includes('Germany'));
        if (!ger || ger.disabled) throw new Error('Germany not unlocked');
        ger.click();
        await new Promise(r => setTimeout(r, 400));
        report.steps.push('country');

        const leagues = [...document.querySelectorAll('#league-grid .choice')];
        const bl1 = leagues.find(b => b.textContent.includes('Bundesliga') && !b.textContent.includes('2.'));
        (bl1 || leagues[0]).click();
        await new Promise(r => setTimeout(r, 2500));
        report.steps.push('league');

        const status = document.getElementById('match-status')?.textContent || '';
        report.matchStatus = status;
        const rows = document.querySelectorAll('#match-list .match-row');
        report.matchCount = rows.length;
        return report;
      } catch (e) {
        report.error = e.message || String(e);
        return report;
      }
    })()
  `);
  console.log('NAV', JSON.stringify(result));
  await sleep(500);
  await capture(win, '02-matches-bl1');

  if (result.matchCount > 0) {
    await win.webContents.executeJavaScript(`
      (async () => {
        document.querySelector('#match-list .match-row')?.click();
        await new Promise(r => setTimeout(r, 3500));
        return document.getElementById('analyze-title')?.textContent || '';
      })()
    `).then((t) => console.log('ANALYZE_TITLE', t));
    await sleep(500);
    await capture(win, '03-analysis');

    // Switch to Setup view
    await win.webContents.executeJavaScript(`
      document.querySelector('.nav-btn[data-view="setup"]').click();
    `);
    await sleep(600);
    await capture(win, '04-setup');
  } else {
    // Still capture setup
    await win.webContents.executeJavaScript(`
      document.querySelector('.nav-btn[data-view="setup"]').click();
    `);
    await sleep(600);
    await capture(win, '03-setup-no-matches');
  }

  // Service-level smoke for OpenLigaDB
  const { getTodayMatches } = require('../src/services/matches');
  const matchesRes = await getTodayMatches('bl1', { highlightly: '', oddsApi: '' }, store);
  console.log('BL1_SMOKE', JSON.stringify({
    ok: matchesRes.ok,
    source: matchesRes.source,
    count: matchesRes.matches?.length,
    sample: matchesRes.matches?.slice(0, 2).map((m) => `${m.home} vs ${m.away}`)
  }));

  fs.writeFileSync(
    path.join(OUT, 'smoke-result.json'),
    JSON.stringify({ nav: result, matches: matchesRes }, null, 2)
  );

  app.exit(matchesRes.ok ? 0 : 1);
});
