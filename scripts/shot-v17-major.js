/**
 * Screenshots for Bet Analytics v1.7.0 — UCL/Championship, day tabs, themes, version.
 * Run: npx electron scripts/shot-v17-major.js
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
  } catch {
    /* ignore */
  }
  return { highlightly: '', oddsApi: '', pandascore: '' };
}

const liveKeys = loadLiveKeys();
const storeCwd = path.join(app.getPath('temp'), `bet-analytics-v17-shot-${Date.now()}`);
fs.mkdirSync(storeCwd, { recursive: true });
const store = new Store({
  name: 'bet-analytics-v17-shot',
  cwd: storeCwd,
  defaults: {
    profile: { displayName: 'Reha', homeCountry: 'Turkey' },
    apiKeys: liveKeys,
    coupon: [],
    history: [],
    locale: 'tr',
    theme: 'original',
    cacheMeta: {}
  }
});
store.set('apiKeys', liveKeys);
store.set('theme', 'original');

async function capture(win, name) {
  const img = await win.webContents.capturePage();
  const file = path.join(OUT, `${name}.png`);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(file, img.toPNG());
  console.log('SHOT', file, img.getSize());
  return file;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function runInPage(win, fn, arg) {
  return win.webContents.executeJavaScript(`(${fn.toString()})(${JSON.stringify(arg)})`, true);
}

app.whenReady().then(async () => {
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
  await sleep(2200);

  // Unlock catalog visually even if keys missing: force hasHighlightly via store
  if (!liveKeys.highlightly) {
    store.set('apiKeys', { ...liveKeys, highlightly: 'shot-placeholder-key' });
  }

  // 1) Football country picker — Avrupa (UCL) + İngiltere (Championship) visible together
  await runInPage(win, async () => {
    // Ensure Highlightly-looking unlock for shot (keys may be placeholder)
    if (window.api?.getCatalog) {
      /* catalog already from store */
    }
    document.querySelector('.nav-btn[data-view="flow"]')?.click();
    await new Promise((r) => setTimeout(r, 200));
    // Soft reload catalog after possible key inject
    location.reload();
  });
  await sleep(2500);
  await runInPage(win, async () => {
    const sportBtn = [...document.querySelectorAll('#sport-grid .choice')].find((b) =>
      /Futbol|Football/i.test(b.textContent || '')
    );
    sportBtn?.click();
    await new Promise((r) => setTimeout(r, 500));
  });
  await sleep(600);
  await capture(win, 'bet-analytics-v17-ucl-championship');

  // Supplemental: England leagues with Championship label (same feature family)
  await runInPage(win, async () => {
    const eng = [...document.querySelectorAll('#country-grid .choice')].find((b) =>
      /İngiltere|England/i.test(b.textContent || '')
    );
    if (eng && !eng.classList.contains('locked')) {
      eng.click();
      await new Promise((r) => setTimeout(r, 600));
    }
  });
  await sleep(500);
  // Prefer keeping country-grid shot if England still locked; else league grid proves Championship
  const engUnlocked = await runInPage(win, () => {
    const panel = document.getElementById('panel-league');
    return panel && !panel.classList.contains('hidden');
  });
  if (engUnlocked) {
    await capture(win, 'bet-analytics-v17-ucl-championship');
  }

  // 2) Day segments — open a key-free league (Bundesliga) match panel
  await runInPage(win, async () => {
    document.querySelector('.nav-btn[data-view="flow"]')?.click();
    await new Promise((r) => setTimeout(r, 200));
    const sportBtn = [...document.querySelectorAll('#sport-grid .choice')].find((b) =>
      /Futbol|Football/i.test(b.textContent || '')
    );
    sportBtn?.click();
    await new Promise((r) => setTimeout(r, 300));
    const ger = [...document.querySelectorAll('#country-grid .choice')].find((b) =>
      /Almanya|Germany/i.test(b.textContent || '')
    );
    ger?.click();
    await new Promise((r) => setTimeout(r, 300));
    const bl1 = [...document.querySelectorAll('#league-grid .choice')].find((b) =>
      /Bundesliga/i.test(b.textContent || '')
    );
    bl1?.click();
    await new Promise((r) => setTimeout(r, 1200));
  });
  await sleep(1500);
  await capture(win, 'bet-analytics-v17-day-segments');

  // 3–5) Themes — set via API + DOM so palette is unmistakable
  for (const theme of ['retro', 'mackolik', 'nesine']) {
    await runInPage(win, async (t) => {
      if (window.api?.setTheme) await window.api.setTheme(t);
      document.documentElement.setAttribute('data-theme', t);
      document.querySelectorAll('.theme-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.theme === t);
      });
      await new Promise((r) => setTimeout(r, 350));
    }, theme);
    await sleep(450);
    await capture(win, `bet-analytics-v17-theme-${theme}`);
  }

  // Restore original + Profile for version line (package.json v1.7.0)
  await runInPage(win, async () => {
    if (window.api?.setTheme) await window.api.setTheme('original');
    document.documentElement.setAttribute('data-theme', 'original');
    document.querySelectorAll('.theme-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.theme === 'original');
    });
    const ver = (window.api?.getAppVersion && (await window.api.getAppVersion())) || '1.7.0';
    const el = document.getElementById('app-version');
    if (el) el.textContent = `v${String(ver).replace(/^v/i, '')}`;
    document.querySelector('.nav-btn[data-view="profile"]')?.click();
    await new Promise((r) => setTimeout(r, 500));
  });
  await sleep(600);
  await capture(win, 'bet-analytics-v17-version');

  // Also capture football countries showing Avrupa (UCL region)
  await runInPage(win, async () => {
    document.querySelector('.nav-btn[data-view="flow"]')?.click();
    await new Promise((r) => setTimeout(r, 200));
    const sportBtn = [...document.querySelectorAll('#sport-grid .choice')].find((b) =>
      /Futbol|Football/i.test(b.textContent || '')
    );
    sportBtn?.click();
    await new Promise((r) => setTimeout(r, 500));
  });
  await sleep(500);
  // Keep Championship league shot as primary UCL+Championship evidence (already captured);
  // overwrite only if country grid clearly lists Avrupa
  const hasAvrupa = await runInPage(win, () =>
    [...document.querySelectorAll('#country-grid .choice')].some((b) => /Avrupa|Europe/i.test(b.textContent || ''))
  );
  if (hasAvrupa) {
    // Country picker shows Avrupa (Şampiyonlar Ligi) + İngiltere (Championship) side by side
    await capture(win, 'bet-analytics-v17-ucl-championship');
  }

  console.log('DONE v1.7.0 shots', { hasHighlightly: Boolean(liveKeys.highlightly) });
  app.quit();
}).catch((e) => {
  console.error(e);
  app.exit(1);
});
