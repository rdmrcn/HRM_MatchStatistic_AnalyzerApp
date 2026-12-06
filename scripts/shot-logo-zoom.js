/**
 * Open brand lightbox and capture screenshot.
 * Run: node_modules\.bin\electron.cmd scripts/shot-logo-zoom.js
 */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const Store = require('electron-store');

const OUT =
  process.env.SHOT_OUT ||
  path.join(
    process.env.USERPROFILE,
    'AppData',
    'Local',
    'Cursor',
    'AgentStores',
    'cursor_agent_stores',
    'bc-a7bc8b70-8e79-4e3f-8e52-ce3dcf0c2607',
    'files',
    'media',
    'bet-analytics-icon-zoom.png'
  );

const store = new Store({
  name: 'bet-analytics-logo-zoom',
  cwd: path.join(app.getPath('temp'), 'bet-analytics-logo-zoom'),
  defaults: {
    profile: { displayName: 'Reha', homeCountry: 'Turkey' },
    apiKeys: { highlightly: '', oddsApi: '', pandascore: '' },
    coupon: [],
    locale: 'tr',
    cacheMeta: {}
  }
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  require('../src/main/ipc').registerIpc(ipcMain, store);
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    show: true,
    backgroundColor: '#1a1c1a',
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, '..', 'src', 'main', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  await win.loadFile(path.join(__dirname, '..', 'src', 'renderer', 'index.html'));
  await sleep(1600);

  const opened = await win.webContents.executeJavaScript(`
    (() => {
      const btn = document.getElementById('brand-mark-btn');
      if (!btn) return { ok: false, reason: 'no-btn' };
      btn.click();
      const box = document.getElementById('brand-lightbox');
      const img = box && box.querySelector('.brand-lightbox-img');
      return {
        ok: Boolean(box && !box.hasAttribute('hidden') && img),
        hidden: box ? box.hasAttribute('hidden') : null,
        naturalWidth: img ? img.naturalWidth : 0
      };
    })()
  `);
  console.log('LIGHTBOX', JSON.stringify(opened));
  if (!opened.ok) {
    console.error('Failed to open lightbox');
    app.exit(2);
    return;
  }

  await sleep(500);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const img = await win.webContents.capturePage();
  fs.writeFileSync(OUT, img.toPNG());
  console.log('SHOT', OUT, img.getSize(), fs.statSync(OUT).size);
  await sleep(200);
  app.quit();
});
