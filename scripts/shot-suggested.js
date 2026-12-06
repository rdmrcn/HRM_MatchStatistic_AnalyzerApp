/**
 * Screenshot Suggested Safe + segment strip.
 * Run: npx electron scripts/shot-suggested.js
 */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const Store = require('electron-store');

const OUT = process.env.SHOT_DIR || path.join(__dirname, '..', 'smoke-shots');
const store = new Store({
  name: 'bet-analytics-suggested-shot',
  cwd: path.join(app.getPath('temp'), 'bet-analytics-suggested-shot'),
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

  const nav = await win.webContents.executeJavaScript(`
    (async () => {
      const report = { steps: [] };
      try {
        document.querySelector('.nav-btn[data-view="suggested"]').click();
        report.steps.push('nav-suggested');
        // Wait for analysis pipeline (OpenLiga today / upcoming fallback)
        for (let i = 0; i < 90; i++) {
          await new Promise((r) => setTimeout(r, 500));
          const cards = document.querySelectorAll('#suggested-list .bet-row').length;
          const status = document.getElementById('suggested-status')?.textContent || '';
          const empty = document.querySelector('#suggested-list .empty')?.textContent || '';
          const loading = /analiz|Analyz|Suggested|Önerilen listesi|yüklen|Loading/i.test(empty);
          const doneEmpty = /öneri yok|No suggestions|bitmemiş maç yok|No unfinished/i.test(empty + ' ' + status);
          if (cards > 0) break;
          if (!loading && doneEmpty && i > 6) break;
        }
        report.band = document.querySelector('#suggested-segments .suggested-seg.active')?.textContent || '';
        report.segCount = document.querySelectorAll('#suggested-segments .suggested-seg').length;
        report.cards = document.querySelectorAll('#suggested-list .bet-row').length;
        report.status = document.getElementById('suggested-status')?.textContent || '';
        report.empty = document.querySelector('#suggested-list .empty')?.textContent || '';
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
  if (!nav.cards) {
    console.error('SHOT_FAILED no cards', JSON.stringify(nav));
    app.exit(1);
    return;
  }

  await sleep(800);
  await capture(win, 'bet-analytics-suggested-safe');

  await win.webContents.executeJavaScript(`
    (async () => {
      const segs = [...document.querySelectorAll('#suggested-segments .suggested-seg')];
      const hard = segs.find((b) => /Zor|Hard/i.test(b.textContent));
      if (hard) hard.click();
      await new Promise((r) => setTimeout(r, 400));
      const mid = segs.find((b) => /Orta-Zor|Medium-Hard/i.test(b.textContent));
      if (mid) mid.click();
      await new Promise((r) => setTimeout(r, 400));
      const medium = segs.find((b) => /Orta(?!-)|Medium(?!-)/i.test(b.textContent));
      if (medium) medium.click();
      await new Promise((r) => setTimeout(r, 400));
      const safe = segs.find((b) => /Güvenli|Safe/i.test(b.textContent));
      if (safe) safe.click();
    })()
  `);
  await sleep(700);
  await capture(win, 'bet-analytics-suggested-segments');

  console.log('DONE');
  app.exit(0);
});
