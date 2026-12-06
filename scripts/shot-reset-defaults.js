/**
 * Screenshot Clear & defaults button on Suggested (crowded UI → one-click reset).
 * Run: "C:\\Program Files\\nodejs\\node.exe" node_modules\\electron\\cli.js scripts/shot-reset-defaults.js
 */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const Store = require('electron-store');

const OUT = process.env.SHOT_DIR || path.join(__dirname, '..', 'smoke-shots');
const store = new Store({
  name: 'bet-analytics-reset-shot',
  cwd: path.join(app.getPath('temp'), 'bet-analytics-reset-shot'),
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

        // Crowd UI: switch away from Safe + tighten filter, then show reset button
        const segs = [...document.querySelectorAll('#suggested-segments .suggested-seg')];
        const hard = segs.find((b) => /Zor|Hard/i.test(b.textContent));
        if (hard) hard.click();
        const thr = document.getElementById('suggested-threshold');
        if (thr) {
          thr.value = '0.40';
          thr.dispatchEvent(new Event('change', { bubbles: true }));
        }
        await new Promise((r) => setTimeout(r, 900));

        // Seed a fake cart entry via state if API allows — otherwise just show Suggested reset UI
        const btn = document.getElementById('btn-reset-defaults-suggested');
        report.hasResetBtn = !!btn;
        report.resetLabel = btn?.textContent?.trim() || '';
        report.band = document.querySelector('#suggested-segments .suggested-seg.active')?.textContent || '';
        report.threshold = document.getElementById('suggested-threshold')?.value || '';
        report.cards = document.querySelectorAll('#suggested-list .bet-row').length;
        report.status = document.getElementById('suggested-status')?.textContent || '';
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
  if (!nav.hasResetBtn) {
    console.error('SHOT_FAILED missing reset button', JSON.stringify(nav));
    app.exit(1);
    return;
  }

  await sleep(500);
  await capture(win, 'bet-analytics-reset-defaults');

  console.log('DONE');
  app.exit(0);
});
