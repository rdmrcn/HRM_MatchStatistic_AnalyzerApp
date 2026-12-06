/**
 * Smoke + screenshots for v1.1 (TR/EN, cart, esports lock, German path).
 * Run: npx electron scripts/smoke-and-shots.js
 */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const Store = require('electron-store');

const OUT = process.env.SHOT_DIR || path.join(__dirname, '..', 'smoke-shots');
const store = new Store({
  name: 'bet-analytics-smoke',
  cwd: path.join(app.getPath('temp'), 'bet-analytics-smoke-v2'),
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
  await sleep(1800);
  await capture(win, '01-tr-sport');

  // EN toggle
  await win.webContents.executeJavaScript(`document.getElementById('lang-en').click()`);
  await sleep(700);
  await capture(win, '02-en-toggle');

  // Back to TR
  await win.webContents.executeJavaScript(`document.getElementById('lang-tr').click()`);
  await sleep(500);

  // Drive German path
  const result = await win.webContents.executeJavaScript(`
    (async () => {
      const report = { steps: [] };
      try {
        const sports = [...document.querySelectorAll('#sport-grid .choice')];
        const foot = sports.find(b => /Futbol|Football/i.test(b.textContent)) || sports[0];
        foot.click();
        await new Promise(r => setTimeout(r, 400));
        report.steps.push('sport');

        const countries = [...document.querySelectorAll('#country-grid .choice')];
        const ger = countries.find(b => /Germany|Almanya/i.test(b.textContent));
        if (!ger) throw new Error('Germany missing');
        ger.click();
        await new Promise(r => setTimeout(r, 400));
        report.steps.push('country');

        const leagues = [...document.querySelectorAll('#league-grid .choice')];
        const bl1 = leagues.find(b => b.textContent.includes('Bundesliga') && !b.textContent.includes('2.'));
        (bl1 || leagues[0]).click();
        await new Promise(r => setTimeout(r, 2800));
        report.steps.push('league');
        report.matchStatus = document.getElementById('match-status')?.textContent || '';
        report.matchCount = document.querySelectorAll('#match-list .match-row').length;
        return report;
      } catch (e) {
        report.error = e.message || String(e);
        return report;
      }
    })()
  `);
  console.log('NAV', JSON.stringify(result));
  await sleep(400);
  await capture(win, '03-matches-bl1');

  if (result.matchCount > 0) {
    await win.webContents.executeJavaScript(`
      (async () => {
        document.querySelector('#match-list .match-row')?.click();
        await new Promise(r => setTimeout(r, 3500));
        const add = document.querySelector('#bet-list .bet-row button');
        if (add && !add.disabled) add.click();
        await new Promise(r => setTimeout(r, 500));
        return document.getElementById('analyze-title')?.textContent || '';
      })()
    `).then((t) => console.log('ANALYZE_TITLE', t));
    await sleep(400);
    await capture(win, '04-analysis-cart-add');

    await win.webContents.executeJavaScript(`
      document.querySelector('.nav-btn[data-view="coupon"]').click();
    `);
    await sleep(700);
    await capture(win, '05-cart');
  }

  // Esports lock state
  await win.webContents.executeJavaScript(`
    (async () => {
      document.querySelector('.nav-btn[data-view="flow"]').click();
      await new Promise(r => setTimeout(r, 300));
      // reset to sport
      const back = document.querySelector('#panel-country .linkback, #panel-league .linkback, #panel-match .linkback, #panel-analyze .linkback');
      // force sport panel via clicking Matches then first steps
      const sports = [...document.querySelectorAll('#sport-grid .choice')];
      if (!sports.length) {
        // navigate back to sport
        for (let i = 0; i < 4; i++) {
          const b = document.querySelector('.linkback');
          if (b) { b.click(); await new Promise(r => setTimeout(r, 200)); }
        }
      }
      const es = [...document.querySelectorAll('#sport-grid .choice')].find(b => /Esports/i.test(b.textContent));
      if (es) {
        es.click();
        await new Promise(r => setTimeout(r, 400));
        const cs = [...document.querySelectorAll('#country-grid .choice')][0];
        if (cs) cs.click();
        await new Promise(r => setTimeout(r, 400));
      }
      return true;
    })()
  `);
  await sleep(600);
  await capture(win, '06-esports-lock');

  // Non-Germany lock (England)
  await win.webContents.executeJavaScript(`
    (async () => {
      for (let i = 0; i < 4; i++) {
        const b = document.querySelector('.panel:not(.hidden) .linkback');
        if (b) { b.click(); await new Promise(r => setTimeout(r, 200)); }
      }
      const foot = [...document.querySelectorAll('#sport-grid .choice')].find(b => /Futbol|Football/i.test(b.textContent));
      foot?.click();
      await new Promise(r => setTimeout(r, 350));
      const eng = [...document.querySelectorAll('#country-grid .choice')].find(b => /England|İngiltere/i.test(b.textContent));
      eng?.click();
      await new Promise(r => setTimeout(r, 400));
      return document.getElementById('lock-banner')?.textContent || '';
    })()
  `).then((t) => console.log('ENGLAND_LOCK', t));
  await sleep(500);
  await capture(win, '07-england-lock');

  // Setup
  await win.webContents.executeJavaScript(`document.querySelector('.nav-btn[data-view="setup"]').click()`);
  await sleep(600);
  await capture(win, '08-setup');

  // Service smokes
  const { getTodayMatches } = require('../src/services/matches');
  const { highlightlyUnlockProbeShape } = require('../src/data/catalog');
  const matchesRes = await getTodayMatches('bl1', { highlightly: '', oddsApi: '', pandascore: '' });
  const lockedEng = await getTodayMatches('eng-pl', { highlightly: '', oddsApi: '', pandascore: '' });
  const lockedCs = await getTodayMatches('cs-majors', { highlightly: '', oddsApi: '', pandascore: '' });
  const probe = highlightlyUnlockProbeShape('eng-pl');

  console.log('BL1_SMOKE', JSON.stringify({
    ok: matchesRes.ok,
    source: matchesRes.source,
    count: matchesRes.matches?.length,
    sample: matchesRes.matches?.slice(0, 2).map((m) => `${m.home} vs ${m.away}`)
  }));
  console.log('ENG_LOCKED', JSON.stringify({ ok: lockedEng.ok, locked: lockedEng.locked, error: lockedEng.error, probe: lockedEng.probe?.url }));
  console.log('CS_LOCKED', JSON.stringify({ ok: lockedCs.ok, locked: lockedCs.locked, error: lockedCs.error }));
  console.log('UNLOCK_PROBE', JSON.stringify(probe));

  fs.writeFileSync(
    path.join(OUT, 'smoke-result.json'),
    JSON.stringify(
      {
        nav: result,
        bl1: matchesRes,
        eng: lockedEng,
        cs: lockedCs,
        probe
      },
      null,
      2
    )
  );

  app.exit(matchesRes.ok ? 0 : 1);
});
