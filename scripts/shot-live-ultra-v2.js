/**
 * Screenshots for v1.6: live ticker, ultra v2 analysis, TR history controls.
 * Run: npx electron scripts/shot-live-ultra-v2.js
 */
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const Store = require('electron-store');

const OUT = process.env.SHOT_DIR || path.join(__dirname, '..', 'smoke-shots');
const store = new Store({
  name: 'bet-analytics-live-ultra-v2-shot',
  cwd: path.join(app.getPath('temp'), 'bet-analytics-live-ultra-v2-shot'),
  defaults: {
    profile: { displayName: 'Reha', homeCountry: 'Turkey' },
    apiKeys: { highlightly: '', oddsApi: '', pandascore: '' },
    coupon: [],
    history: [
      {
        id: 'h_demo_won',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        stake: 100,
        currency: 'TRY',
        totalOdds: 1.85,
        potentialPayout: 185,
        potentialProfit: 85,
        riskLevel: 2,
        riskKey: 'moderate',
        status: 'won',
        settledAt: new Date(Date.now() - 86400000).toISOString(),
        settleMode: 'manual',
        settleNote: 'Demo settle for screenshot',
        legs: [
          {
            id: '1',
            matchId: '1',
            matchLabel: 'Demo Home vs Demo Away',
            home: 'Demo Home',
            away: 'Demo Away',
            market: 'Match Winner',
            selection: 'Demo Home',
            probability: 62,
            cartOdds: 1.85,
            kickoff: new Date(Date.now() - 86400000 * 2).toISOString(),
            leagueId: 'bl1',
            leagueName: '1. Bundesliga',
            sport: 'football',
            provider: 'openligadb',
            riskLevel: 2,
            resultStatus: 'won',
            finalScore: '2:1',
            resultText: 'Won (2:1)'
          }
        ]
      },
      {
        id: 'h_demo_lost',
        createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
        stake: 50,
        currency: 'TRY',
        totalOdds: 2.4,
        potentialPayout: 120,
        potentialProfit: 70,
        riskLevel: 2,
        riskKey: 'moderate',
        status: 'lost',
        settledAt: new Date(Date.now() - 86400000 * 3).toISOString(),
        settleMode: 'manual',
        settleNote: 'Demo lost',
        legs: [
          {
            id: '2',
            matchId: '2',
            matchLabel: 'Side A vs Side B',
            home: 'Side A',
            away: 'Side B',
            market: 'Totals',
            selection: 'Over 2.5',
            probability: 55,
            cartOdds: 2.4,
            kickoff: new Date(Date.now() - 86400000 * 4).toISOString(),
            leagueId: 'bl1',
            riskLevel: 2,
            resultStatus: 'lost',
            finalScore: '0:1',
            resultText: 'Lost (0:1, total 1)'
          }
        ]
      },
      {
        id: 'h_demo_open',
        createdAt: new Date().toISOString(),
        stake: 200,
        currency: 'TRY',
        totalOdds: 1.55,
        potentialPayout: 310,
        potentialProfit: 110,
        riskLevel: 1,
        riskKey: 'safe',
        status: 'open',
        settledAt: null,
        settleMode: null,
        settleNote: null,
        legs: [
          {
            id: '3',
            matchId: '3',
            matchLabel: 'Open FC vs Pending SC',
            home: 'Open FC',
            away: 'Pending SC',
            market: 'Match Winner',
            selection: 'Open FC',
            probability: 68,
            cartOdds: 1.55,
            kickoff: new Date(Date.now() + 3600000 * 6).toISOString(),
            leagueId: 'bl1',
            riskLevel: 1,
            resultStatus: 'pending',
            finalScore: null,
            resultText: null
          }
        ]
      }
    ],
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
  await sleep(2200);

  // Wait for ticker chips
  const tickerWait = await win.webContents.executeJavaScript(`
    (async () => {
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => setTimeout(r, 400));
        const chips = document.querySelectorAll('.ticker-chip').length;
        const empty = document.querySelector('.live-ticker-empty')?.textContent || '';
        if (chips > 0 || /yok|No unfinished|bitmemiş/i.test(empty)) {
          return { chips, empty };
        }
      }
      return { chips: document.querySelectorAll('.ticker-chip').length, empty: 'timeout' };
    })()
  `);
  console.log('TICKER', JSON.stringify(tickerWait));
  await capture(win, 'bet-analytics-live-ticker');

  // Ultra v2 analysis via Bundesliga or NHL
  const analyze = await win.webContents.executeJavaScript(`
    (async () => {
      const report = { steps: [] };
      try {
        document.querySelector('.nav-btn[data-view="flow"]')?.click();
        await new Promise((r) => setTimeout(r, 400));
        const sports = [...document.querySelectorAll('#sport-grid .choice, #sport-grid button')];
        const foot = sports.find((b) => /Futbol|Football/i.test(b.textContent)) || sports[0];
        foot.click();
        report.steps.push('sport');
        await new Promise((r) => setTimeout(r, 400));
        const countries = [...document.querySelectorAll('#country-grid .choice, #country-grid button')];
        const ger = countries.find((b) => /Germany|Almanya/i.test(b.textContent));
        if (!ger) throw new Error('Germany missing');
        ger.click();
        report.steps.push('germany');
        await new Promise((r) => setTimeout(r, 400));
        const leagues = [...document.querySelectorAll('#league-grid .choice, #league-grid button')];
        const bl1 = leagues.find((b) => /Bundesliga/i.test(b.textContent) && !/2\\.|3\\./.test(b.textContent)) || leagues[0];
        bl1.click();
        report.steps.push('bl1');
        for (let i = 0; i < 50; i++) {
          await new Promise((r) => setTimeout(r, 400));
          const rows = document.querySelectorAll('#match-list .match-row, #match-list button').length;
          report.matchRows = rows;
          if (rows > 0) break;
          const empty = document.querySelector('#match-list .empty')?.textContent || '';
          if (/yok|No unfinished/i.test(empty) && i > 10) {
            // fallback NHL
            document.querySelector('.nav-btn[data-view="flow"]')?.click();
            await new Promise((r) => setTimeout(r, 300));
            const sports2 = [...document.querySelectorAll('#sport-grid .choice, #sport-grid button')];
            const hockey = sports2.find((b) => /Hokey|Hockey/i.test(b.textContent));
            if (!hockey) throw new Error('no matches and no hockey');
            hockey.click();
            await new Promise((r) => setTimeout(r, 400));
            const countries2 = [...document.querySelectorAll('#country-grid .choice, #country-grid button')];
            (countries2.find((b) => /NHL/i.test(b.textContent)) || countries2[0]).click();
            await new Promise((r) => setTimeout(r, 400));
            const leagues2 = [...document.querySelectorAll('#league-grid .choice, #league-grid button')];
            (leagues2.find((b) => /NHL/i.test(b.textContent)) || leagues2[0]).click();
            report.steps.push('nhl-fallback');
            for (let j = 0; j < 40; j++) {
              await new Promise((r) => setTimeout(r, 400));
              const rows2 = document.querySelectorAll('#match-list .match-row, #match-list button').length;
              report.matchRows = rows2;
              if (rows2 > 0) break;
            }
            break;
          }
        }
        const row = document.querySelector('#match-list .match-row, #match-list button');
        if (!row) {
          report.error = 'no match row';
          return report;
        }
        row.click();
        report.steps.push('analyze-open');
        for (let i = 0; i < 50; i++) {
          await new Promise((r) => setTimeout(r, 400));
          const ctx = document.querySelectorAll('#context-grid .ctx').length;
          const bets = document.querySelectorAll('#bet-list .bet-row').length;
          report.ctx = ctx;
          report.bets = bets;
          if (ctx > 0 || /yok|No high-confidence|öneri yok/i.test(document.getElementById('bet-list')?.textContent || '')) {
            break;
          }
        }
        // Scroll analyze into view a bit
        document.getElementById('context-grid')?.scrollIntoView({ block: 'start' });
        return report;
      } catch (e) {
        report.error = e.message || String(e);
        return report;
      }
    })()
  `);
  console.log('ANALYZE', JSON.stringify(analyze));
  await sleep(800);
  await capture(win, 'bet-analytics-ultra-v2');

  // History filters (TR)
  const hist = await win.webContents.executeJavaScript(`
    (async () => {
      document.querySelector('.nav-btn[data-view="history"]')?.click();
      await new Promise((r) => setTimeout(r, 700));
      const status = document.getElementById('history-filter-status');
      if (status) status.value = 'won';
      status?.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 300));
      const toggle = document.querySelector('.history-entry-toggle');
      toggle?.click();
      await new Promise((r) => setTimeout(r, 300));
      return {
        entries: document.querySelectorAll('.history-entry').length,
        filters: !!document.getElementById('history-filters'),
        detail: !!document.querySelector('.history-detail-grid')
      };
    })()
  `);
  console.log('HISTORY', JSON.stringify(hist));
  await sleep(500);
  await capture(win, 'bet-analytics-tr-history-controls');

  const result = {
    ok: !analyze.error,
    ticker: tickerWait,
    analyze,
    history: hist,
    out: OUT
  };
  fs.writeFileSync(path.join(OUT, 'live-ultra-v2-result.json'), JSON.stringify(result, null, 2));
  console.log('DONE', JSON.stringify(result));
  app.exit(analyze.error ? 1 : 0);
});
