/**
 * Screenshots: NHL sport flow + ultra analysis why/context.
 * Run: npx electron scripts/shot-nhl-ultra.js
 */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const Store = require('electron-store');

const OUT = process.env.SHOT_DIR || path.join(__dirname, '..', 'smoke-shots');
const store = new Store({
  name: 'bet-analytics-nhl-ultra-shot',
  cwd: path.join(app.getPath('temp'), 'bet-analytics-nhl-ultra-shot'),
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
  await sleep(1400);

  const nhlNav = await win.webContents.executeJavaScript(`
    (async () => {
      const report = { steps: [] };
      try {
        document.querySelector('.nav-btn[data-view="matches"]')?.click();
        report.steps.push('nav-matches');
        await new Promise((r) => setTimeout(r, 400));
        // Sport grid — Ice Hockey / Buz Hokeyi
        const sports = [...document.querySelectorAll('#sport-grid button, #sport-grid .choice')];
        const hockey = sports.find((b) => /Hokey|Hockey|NHL/i.test(b.textContent));
        if (!hockey) {
          report.error = 'no hockey sport button: ' + sports.map((b) => b.textContent).join(' | ');
          return report;
        }
        hockey.click();
        report.steps.push('sport-hockey');
        await new Promise((r) => setTimeout(r, 500));
        const countries = [...document.querySelectorAll('#country-grid button, #country-grid .choice')];
        const nhlRegion = countries.find((b) => /NHL/i.test(b.textContent)) || countries[0];
        if (!nhlRegion) {
          report.error = 'no NHL region';
          return report;
        }
        nhlRegion.click();
        report.steps.push('region-nhl');
        await new Promise((r) => setTimeout(r, 500));
        const leagues = [...document.querySelectorAll('#league-grid button, #league-grid .choice')];
        const nhl = leagues.find((b) => /NHL/i.test(b.textContent)) || leagues[0];
        if (!nhl) {
          report.error = 'no NHL league';
          return report;
        }
        nhl.click();
        report.steps.push('league-nhl');
        // Wait for matches
        for (let i = 0; i < 60; i++) {
          await new Promise((r) => setTimeout(r, 400));
          const rows = document.querySelectorAll('#match-list .match-row, #match-list button').length;
          const empty = document.querySelector('#match-list .empty')?.textContent || '';
          const status = document.getElementById('match-status')?.textContent || '';
          report.matchRows = rows;
          report.empty = empty;
          report.status = status;
          if (rows > 0) break;
          if (/yok|No unfinished|bitmemiş maç yok/i.test(empty) && i > 8) break;
        }
        return report;
      } catch (e) {
        report.error = e.message || String(e);
        return report;
      }
    })()
  `);
  console.log('NHL_NAV', JSON.stringify(nhlNav));
  if (nhlNav.error) {
    console.error('SHOT_FAILED', nhlNav.error);
    app.exit(1);
    return;
  }

  await sleep(600);
  await capture(win, 'bet-analytics-nhl');

  const analyze = await win.webContents.executeJavaScript(`
    (async () => {
      const report = { steps: [] };
      try {
        const rows = [...document.querySelectorAll('#match-list .match-row, #match-list button')];
        if (!rows.length) {
          // Fall back: open Bundesliga for ultra analysis screenshot if NHL day empty of clickable rows
          document.querySelector('.nav-btn[data-view="matches"]')?.click();
          await new Promise((r) => setTimeout(r, 300));
          const sports = [...document.querySelectorAll('#sport-grid button, #sport-grid .choice')];
          const foot = sports.find((b) => /Futbol|Football/i.test(b.textContent));
          foot?.click();
          await new Promise((r) => setTimeout(r, 400));
          const countries = [...document.querySelectorAll('#country-grid button, #country-grid .choice')];
          const ger = countries.find((b) => /Almanya|Germany/i.test(b.textContent));
          ger?.click();
          await new Promise((r) => setTimeout(r, 400));
          const leagues = [...document.querySelectorAll('#league-grid button, #league-grid .choice')];
          const bl1 = leagues.find((b) => /Bundesliga/i.test(b.textContent) && !/2\\./.test(b.textContent)) || leagues[0];
          bl1?.click();
          for (let i = 0; i < 50; i++) {
            await new Promise((r) => setTimeout(r, 400));
            if (document.querySelectorAll('#match-list .match-row, #match-list button').length) break;
          }
          report.fallback = 'bl1';
        }
        const pick = [...document.querySelectorAll('#match-list .match-row, #match-list button')][0];
        if (!pick) {
          report.error = 'no match to analyze';
          return report;
        }
        pick.click();
        report.steps.push('match-click');
        // Wait analyze panel
        for (let i = 0; i < 80; i++) {
          await new Promise((r) => setTimeout(r, 400));
          const bets = document.querySelectorAll('#bet-list .bet-row').length;
          const why = document.querySelectorAll('#bet-list .why-list li').length;
          const ctx = document.querySelectorAll('#context-grid .ctx').length;
          report.bets = bets;
          report.why = why;
          report.ctx = ctx;
          const empty = document.querySelector('#bet-list .empty')?.textContent || '';
          if (bets > 0 && (why > 0 || ctx >= 6)) break;
          if (/yok|No high-confidence|öneri yok/i.test(empty) && i > 10) {
            // try Hard / Bold risk to force some picks for screenshot
            const bold = [...document.querySelectorAll('#risk-meters button, .risk-btn, [data-risk]')].find((b) =>
              /Cesur|Bold|3/.test(b.textContent)
            );
            bold?.click();
          }
        }
        // Prefer showing Safe with why bullets — scroll bet list into view
        document.getElementById('bet-list')?.scrollIntoView({ block: 'center' });
        return report;
      } catch (e) {
        report.error = e.message || String(e);
        return report;
      }
    })()
  `);
  console.log('ANALYZE', JSON.stringify(analyze));
  if (analyze.error) {
    console.error('SHOT_FAILED', analyze.error);
    app.exit(1);
    return;
  }
  if (!analyze.bets) {
    console.error('SHOT_FAILED no analysis bets', JSON.stringify(analyze));
    app.exit(1);
    return;
  }

  await sleep(700);
  await capture(win, 'bet-analytics-ultra-analysis');

  console.log('DONE');
  app.exit(0);
});
