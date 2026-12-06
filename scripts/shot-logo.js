/**
 * Capture sidebar with new brand mark.
 * Run: node_modules\.bin\electron.cmd scripts/shot-logo.js
 */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const Store = require('electron-store');

const OUT = process.env.SHOT_OUT
  || path.join(
    process.env.USERPROFILE,
    'AppData',
    'Local',
    'Cursor',
    'AgentStores',
    'cursor_agent_stores',
    'bc-a7bc8b70-8e79-4e3f-8e52-ce3dcf0c2607',
    'files',
    'media',
    'bet-analytics-icon-ui.png'
  );

const store = new Store({
  name: 'bet-analytics-logo-shot',
  cwd: path.join(app.getPath('temp'), 'bet-analytics-logo-shot'),
  defaults: {
    profile: { displayName: 'Reha', homeCountry: 'Turkey' },
    apiKeys: { highlightly: '', oddsApi: '', pandascore: '' },
    coupon: [],
    locale: 'tr',
    cacheMeta: {}
  }
});

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

app.whenReady().then(async () => {
  const { registerIpc } = require('../src/main/ipc');
  registerIpc(ipcMain, store);

  const iconPath = path.join(__dirname, '..', 'build', 'icon.ico');
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    show: true,
    backgroundColor: '#1a1c1a',
    icon: iconPath,
    webPreferences: {
      preload: path.join(__dirname, '..', 'src', 'main', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  await win.loadFile(path.join(__dirname, '..', 'src', 'renderer', 'index.html'));
  await sleep(1600);

  const ok = await win.webContents.executeJavaScript(`
    (() => {
      const img = document.querySelector('img.brand-mark');
      if (!img) return { ok: false, reason: 'no-img' };
      return {
        ok: Boolean(img.complete && img.naturalWidth > 0),
        src: img.getAttribute('src'),
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight
      };
    })()
  `);
  console.log('BRAND_MARK', JSON.stringify(ok));
  if (!ok.ok) {
    console.error('Brand mark failed to load');
    app.exit(2);
    return;
  }

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const img = await win.webContents.capturePage();
  fs.writeFileSync(OUT, img.toPNG());
  console.log('SHOT', OUT, img.getSize());
  await sleep(300);
  app.quit();
});
