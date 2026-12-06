/**
 * History feature screenshots: play panel, list, trust panel.
 * Run: npx electron scripts/shot-history.js
 * Env SHOT_DIR overrides output folder.
 */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const Store = require('electron-store');
const { getTodayMatches } = require('../src/services/matches');
const { createHistoryEntry } = require('../src/services/history');

const OUT =
  process.env.SHOT_DIR ||
  path.join(
    'C:',
    'Users',
    'pc',
    'AppData',
    'Local',
    'Cursor',
    'AgentStores',
    'cursor_agent_stores',
    'bc-a7bc8b70-8e79-4e3f-8e52-ce3dcf0c2607',
    'files',
    'media'
  );

const store = new Store({
  name: 'bet-analytics-smoke-history',
  cwd: path.join(require('os').tmpdir(), 'bet-analytics-smoke-history-v1'),
  defaults: {
    profile: { displayName: 'Reha', homeCountry: 'Turkey' },
    apiKeys: { highlightly: '', oddsApi: '', pandascore: '' },
    coupon: [],
    history: [],
    locale: 'tr',
    cacheMeta: {}
  }
});

function futureKickoff(iso) {
  if (!iso) return new Date(Date.now() + 4 * 3600 * 1000).toISOString();
  const t = new Date(iso).getTime();
  if (!Number.isNaN(t) && t > Date.now()) return iso;
  return new Date(Date.now() + 4 * 3600 * 1000).toISOString();
}

function seedSettledHistory(templateLegs) {
  const entries = [];
  // 7 won + 2 lost at Moderate → green vs 7/10 target with sample size
  for (let i = 0; i < 7; i++) {
    const made = createHistoryEntry({
      legs: templateLegs.map((l, idx) => ({ ...l, id: `${l.id}-w${i}-${idx}` })),
      stake: 100 + i * 10,
      riskLevel: 2
    });
    if (!made.ok) continue;
    entries.push({
      ...made.entry,
      id: `shot-won-${i}`,
      status: 'won',
      settleMode: 'auto',
      settledAt: new Date(Date.now() - (i + 1) * 86400000).toISOString(),
      settleNote: 'All legs won',
      legs: made.entry.legs.map((leg) => ({
        ...leg,
        resultStatus: 'won',
        finalScore: '2:1',
        resultText: 'Won (2:1)'
      }))
    });
  }
  for (let i = 0; i < 2; i++) {
    const made = createHistoryEntry({
      legs: templateLegs.map((l, idx) => ({ ...l, id: `${l.id}-l${i}-${idx}` })),
      stake: 80,
      riskLevel: 2
    });
    if (!made.ok) continue;
    entries.push({
      ...made.entry,
      id: `shot-lost-${i}`,
      status: 'lost',
      settleMode: 'auto',
      settledAt: new Date(Date.now() - (8 + i) * 86400000).toISOString(),
      settleNote: `Lost legs: ${made.entry.legs[0].selection}`,
      legs: made.entry.legs.map((leg, idx) => ({
        ...leg,
        resultStatus: idx === 0 ? 'lost' : 'won',
        finalScore: idx === 0 ? '0:0' : '2:1',
        resultText: idx === 0 ? 'Lost (0:0)' : 'Won (2:1)'
      }))
    });
  }
  // one open pending entry
  const open = createHistoryEntry({
    legs: templateLegs.map((l, idx) => ({ ...l, id: `${l.id}-open-${idx}` })),
    stake: 150,
    riskLevel: 2
  });
  if (open.ok) {
    entries.unshift({
      ...open.entry,
      id: 'shot-open-1',
      status: 'open',
      createdAt: new Date().toISOString()
    });
  }
  // one Safe-level settled for by-risk strip
  const safe = createHistoryEntry({
    legs: templateLegs.slice(0, 1).map((l) => ({ ...l, id: `${l.id}-safe`, riskLevel: 1 })),
    stake: 50,
    riskLevel: 1
  });
  if (safe.ok) {
    entries.push({
      ...safe.entry,
      id: 'shot-safe-1',
      status: 'won',
      settleMode: 'manual',
      settledAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      settleNote: 'Manual settle: won',
      legs: safe.entry.legs.map((leg) => ({
        ...leg,
        resultStatus: 'won',
        finalScore: '1:0',
        resultText: 'Won (1:0)'
      }))
    });
  }
  return entries;
}

app.whenReady().then(async () => {
  const bl1 = await getTodayMatches('bl1', { highlightly: '', oddsApi: '', pandascore: '' });
  let real = (bl1.matches || []).slice(0, 2);
  if (!real.length) {
    // Fall back to finished-season look using invented kickoff only — keep team names from empty abort
    console.error('No unfinished BL1 matches — trying openligadb current unfinished any day');
    const all = await getTodayMatches('bl1', { highlightly: '', oddsApi: '', pandascore: '' });
    real = (all.matches || []).slice(0, 2);
  }
  if (!real.length) {
    console.error('HISTORY_SHOT_ABORT: no real BL1 fixtures to seed');
    app.exit(2);
    return;
  }

  const legs = real.map((m, i) => {
    const fair = i === 0 ? 1.72 : 1.45;
    return {
      id: `${m.id}:hist:${i}`,
      matchId: m.id,
      matchLabel: `${m.home} vs ${m.away}`,
      market: i === 0 ? 'Match Winner' : 'Totals',
      selection: i === 0 ? m.home : 'Over 1.5',
      probability: i === 0 ? 58.2 : 71.0,
      probabilityRaw: i === 0 ? 0.582 : 0.71,
      modelFairOdds: fair,
      cartOdds: fair,
      reasoning: 'Screenshot seed from live OpenLigaDB fixture',
      kickoff: futureKickoff(m.kickoff),
      notStarted: true,
      started: false,
      finished: false,
      home: m.home,
      away: m.away,
      leagueId: m.leagueId || 'bl1',
      leagueName: m.leagueName || '1. Bundesliga',
      sport: 'football',
      provider: m.provider || 'openligadb',
      riskLevel: 2
    };
  });

  store.set('coupon', legs);
  store.set('history', seedSettledHistory(legs));
  store.set('locale', 'tr');

  require('../src/main/ipc').registerIpc(ipcMain, store);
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
  await new Promise((r) => setTimeout(r, 1800));
  fs.mkdirSync(OUT, { recursive: true });

  // 1) Play panel on cart
  await win.webContents.executeJavaScript(`document.querySelector('.nav-btn[data-view="coupon"]').click()`);
  await new Promise((r) => setTimeout(r, 700));
  await win.webContents.executeJavaScript(`document.getElementById('btn-play-coupon').click()`);
  await new Promise((r) => setTimeout(r, 700));
  await win.webContents.executeJavaScript(`
    const s = document.getElementById('play-stake');
    s.value = '100';
    s.dispatchEvent(new Event('input', { bubbles: true }));
  `);
  await new Promise((r) => setTimeout(r, 400));
  fs.writeFileSync(path.join(OUT, 'bet-analytics-history-play.png'), (await win.webContents.capturePage()).toPNG());

  // 2) History list
  await win.webContents.executeJavaScript(`document.querySelector('.nav-btn[data-view="history"]').click()`);
  await new Promise((r) => setTimeout(r, 1200));
  fs.writeFileSync(path.join(OUT, 'bet-analytics-history-list.png'), (await win.webContents.capturePage()).toPNG());

  // 3) Trust panel focus — scroll top already shows trust; crop via full page same as list but ensure trust visible
  await win.webContents.executeJavaScript(`document.getElementById('history-trust')?.scrollIntoView({block:'start'})`);
  await new Promise((r) => setTimeout(r, 400));
  fs.writeFileSync(path.join(OUT, 'bet-analytics-history-trust.png'), (await win.webContents.capturePage()).toPNG());

  console.log('HISTORY_SHOTS_OK', OUT);
  app.exit(0);
});
