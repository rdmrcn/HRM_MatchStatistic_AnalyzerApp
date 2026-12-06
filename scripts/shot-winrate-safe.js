/**
 * Screenshot Safe (default) analysis + cart probability filter for win-rate retune.
 * Run: npx electron scripts/shot-winrate-safe.js
 */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const Store = require('electron-store');

const OUT = process.env.SHOT_DIR || path.join(__dirname, '..', 'smoke-shots');
const store = new Store({
  name: 'bet-analytics-winrate-shot',
  cwd: path.join(app.getPath('temp'), 'bet-analytics-winrate-shot'),
  defaults: {
    profile: { displayName: 'Reha', homeCountry: 'Turkey' },
    apiKeys: { highlightly: '', oddsApi: '', pandascore: '' },
    coupon: [],
    locale: 'tr',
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
    height: 900,
    show: true,
    backgroundColor: '#1a1c1a',
    webPreferences: {
      preload: path.join(__dirname, '..', 'src/main/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  await win.loadFile(path.join(__dirname, '..', 'src/renderer/index.html'));
  await sleep(1600);

  const nav = await win.webContents.executeJavaScript(`
    (async () => {
      const report = { steps: [] };
      try {
        const sports = [...document.querySelectorAll('#sport-grid .choice')];
        const foot = sports.find((b) => /Futbol|Football/i.test(b.textContent)) || sports[0];
        foot.click();
        await new Promise((r) => setTimeout(r, 400));
        report.steps.push('sport');

        const countries = [...document.querySelectorAll('#country-grid .choice')];
        const ger = countries.find((b) => /Germany|Almanya/i.test(b.textContent));
        if (!ger) throw new Error('Germany missing');
        ger.click();
        await new Promise((r) => setTimeout(r, 400));
        report.steps.push('country');

        const leagues = [...document.querySelectorAll('#league-grid .choice')];
        const bl1 = leagues.find((b) => b.textContent.includes('Bundesliga') && !b.textContent.includes('2.'));
        (bl1 || leagues[0]).click();
        await new Promise((r) => setTimeout(r, 3200));
        report.steps.push('league');
        report.matchCount = document.querySelectorAll('#match-list .match-row').length;

        const row = document.querySelector('#match-list .match-row');
        if (!row) throw new Error('No unfinished matches for screenshot');
        row.click();
        await new Promise((r) => setTimeout(r, 3800));
        report.steps.push('analyze');
        report.riskActive = document.querySelector('#risk-scale .risk-btn.active')?.textContent || '';
        report.suggestionCount = document.querySelectorAll('#bet-list .bet-row').length;
        report.probFirst = document.querySelector('#bet-list .bet-row .prob')?.textContent || '';
        report.winrate = document.getElementById('analyze-winrate')?.textContent || '';
        return report;
      } catch (e) {
        report.error = e.message || String(e);
        return report;
      }
    })()
  `);
  console.log('NAV', JSON.stringify(nav));

  if (nav.error) {
    console.error('SHOT_FAILED', nav.error);
    app.exit(1);
    return;
  }

  await capture(win, 'bet-analytics-winrate-safe');

  await win.webContents.executeJavaScript(`
    document.querySelector('.nav-btn[data-view="coupon"]').click();
  `);
  await sleep(700);
  await capture(win, 'bet-analytics-winrate-cart-filter');

  console.log('DONE');
  app.exit(0);
});
