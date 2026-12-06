/* global api */

const state = {
  catalog: null,
  keys: null,
  profile: null,
  sport: null,
  country: null,
  league: null,
  matches: [],
  selectedMatch: null,
  riskLevel: 1,
  analysis: null,
  coupon: [],
  panel: 'sport'
};

const RISK_UI = [
  { id: 1, label: 'Safe' },
  { id: 2, label: 'Moderate' },
  { id: 3, label: 'Bold' },
  { id: 4, label: 'Longshot' }
];

async function init() {
  bindNav();
  bindSetup();
  bindProfile();
  bindFlow();
  await refreshMeta();
  renderCapabilities();
  renderProfileChip();
  renderSportGrid();
  await refreshCoupon();
  showView('flow');
}

async function refreshMeta() {
  state.catalog = await api.getCatalog();
  state.keys = await api.getKeys();
  state.profile = await api.getProfile();
}

function bindNav() {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      showView(btn.dataset.view);
    });
  });
}

function showView(name) {
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  document.getElementById(`view-${name}`).classList.add('active');
  const titles = {
    flow: ['Matches', 'Sport → country → league → today’s fixtures'],
    coupon: ['Coupon', 'Combine suggested bets'],
    profile: ['Profile', 'Local user area on this PC'],
    setup: ['Setup', 'API keys & data sources']
  };
  const t = titles[name] || ['Bet Analytics', ''];
  document.getElementById('view-title').textContent = t[0];
  document.getElementById('view-sub').textContent = t[1];
  if (name === 'setup') fillSetupForm();
  if (name === 'profile') fillProfileForm();
  if (name === 'coupon') renderCoupon();
}

function renderCapabilities() {
  const caps = state.catalog?.capabilities || {};
  const el = document.getElementById('cap-pills');
  el.innerHTML = '';
  const pills = [
    { ok: true, text: 'OpenLigaDB' },
    { ok: caps.hasHighlightly, text: caps.hasHighlightly ? 'Highlightly' : 'Highlightly off' },
    { ok: caps.hasOddsApi, text: caps.hasOddsApi ? 'Odds API' : 'Odds off' }
  ];
  for (const p of pills) {
    const s = document.createElement('span');
    s.className = `pill ${p.ok ? 'ok' : 'warn'}`;
    s.textContent = p.text;
    el.appendChild(s);
  }
}

function renderProfileChip() {
  const name = state.profile?.displayName || 'Analyst';
  document.getElementById('profile-chip').textContent = name;
}

function setStepper(active) {
  document.querySelectorAll('.step').forEach((s) => {
    s.classList.toggle('active', s.dataset.step === active);
  });
}

function showPanel(name) {
  state.panel = name;
  ['sport', 'country', 'league', 'match', 'analyze'].forEach((p) => {
    document.getElementById(`panel-${p}`).classList.toggle('hidden', p !== name);
  });
  setStepper(name === 'analyze' ? 'analyze' : name);
}

function bindFlow() {
  document.querySelectorAll('[data-back]').forEach((btn) => {
    btn.addEventListener('click', () => showPanel(btn.dataset.back));
  });
  document.getElementById('btn-refresh-matches').addEventListener('click', () => loadMatches());
}

function renderSportGrid() {
  const grid = document.getElementById('sport-grid');
  grid.innerHTML = '';
  for (const sport of state.catalog.sports) {
    const btn = document.createElement('button');
    btn.className = 'choice';
    btn.innerHTML = `<div class="title">${escapeHtml(sport.name)}</div><div class="meta">${sport.countries.length} regions</div>`;
    btn.addEventListener('click', () => {
      state.sport = sport;
      state.country = null;
      state.league = null;
      renderCountryGrid();
      showPanel('country');
    });
    grid.appendChild(btn);
  }
}

function renderCountryGrid() {
  const grid = document.getElementById('country-grid');
  grid.innerHTML = '';
  for (const c of state.sport.countries) {
    const btn = document.createElement('button');
    btn.className = 'choice';
    btn.disabled = !c.unlocked;
    btn.innerHTML = `
      <div class="title">${escapeHtml(c.name)}</div>
      <div class="meta">${c.keyFree ? 'Key-free via OpenLigaDB' : 'Needs Highlightly key'}</div>
      ${c.unlocked ? '' : `<div class="lock">${escapeHtml(c.lockReason || 'Locked')}</div>`}
    `;
    if (c.unlocked) {
      btn.addEventListener('click', () => {
        state.country = c;
        state.league = null;
        renderLeagueGrid();
        showPanel('league');
      });
    }
    grid.appendChild(btn);
  }
}

function renderLeagueGrid() {
  const grid = document.getElementById('league-grid');
  grid.innerHTML = '';
  for (const l of state.country.leagues) {
    const btn = document.createElement('button');
    btn.className = 'choice';
    btn.disabled = !l.unlocked;
    btn.innerHTML = `
      <div class="title">${escapeHtml(l.name)}</div>
      <div class="meta">${escapeHtml(l.provider)}</div>
      ${l.unlocked ? '' : `<div class="lock">${escapeHtml(l.lockReason || 'Locked')}</div>`}
    `;
    if (l.unlocked) {
      btn.addEventListener('click', async () => {
        state.league = l;
        showPanel('match');
        document.getElementById('match-heading').textContent = `${l.name} — today`;
        await loadMatches();
      });
    }
    grid.appendChild(btn);
  }
}

async function loadMatches() {
  const status = document.getElementById('match-status');
  const list = document.getElementById('match-list');
  status.textContent = 'Loading today’s unfinished matches…';
  status.className = 'status-line';
  list.innerHTML = '';
  try {
    const res = await api.getMatches(state.league.id);
    if (!res.ok) {
      status.textContent = res.error || 'Could not load matches.';
      status.className = 'status-line err';
      if (res.locked) {
        list.innerHTML = `<div class="empty">${escapeHtml(res.error)}</div>`;
      }
      return;
    }
    state.matches = res.matches || [];
    const src = res.source ? ` · source ${res.source}` : '';
    status.textContent = `${state.matches.length} unfinished match(es)${src}`;
    status.className = 'status-line ok';
    if (!state.matches.length) {
      list.innerHTML =
        '<div class="empty">No unfinished matches for today in this league (or the matchday has not started). Try Refresh later.</div>';
      return;
    }
    for (const m of state.matches) {
      const row = document.createElement('div');
      row.className = 'match-row';
      const when = formatKickoff(m.kickoff);
      row.innerHTML = `
        <div>
          <div class="match-teams">${escapeHtml(m.home)} vs ${escapeHtml(m.away)}</div>
          <div class="match-meta">${escapeHtml(when)} · ${escapeHtml(m.provider || '')}</div>
        </div>
        <button class="btn primary">Analyze</button>
      `;
      row.addEventListener('click', () => openAnalyze(m));
      list.appendChild(row);
    }
  } catch (e) {
    status.textContent = e.message || String(e);
    status.className = 'status-line err';
  }
}

function formatKickoff(iso) {
  if (!iso) return 'Kickoff TBD';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString(undefined, {
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    day: 'numeric',
    month: 'short'
  });
}

async function openAnalyze(match) {
  state.selectedMatch = match;
  state.riskLevel = 1;
  showPanel('analyze');
  document.getElementById('analyze-title').textContent = `${match.home} vs ${match.away}`;
  document.getElementById('analyze-sub').textContent = `${state.league.name} · ${formatKickoff(match.kickoff)}`;
  renderRiskScale();
  await runAnalysis();
}

function renderRiskScale() {
  const el = document.getElementById('risk-scale');
  el.innerHTML = '';
  for (const r of RISK_UI) {
    const btn = document.createElement('button');
    btn.className = `risk-btn${r.id === state.riskLevel ? ' active' : ''}`;
    btn.innerHTML = `<span class="rlabel">${r.id}. ${r.label}</span>`;
    btn.addEventListener('click', async () => {
      state.riskLevel = r.id;
      renderRiskScale();
      await runAnalysis();
    });
    el.appendChild(btn);
  }
}

async function runAnalysis() {
  const betList = document.getElementById('bet-list');
  const ctx = document.getElementById('context-grid');
  const disc = document.getElementById('analyze-disclaimer');
  const oddsNote = document.getElementById('odds-note');
  betList.innerHTML = '<div class="empty">Analyzing with available data…</div>';
  ctx.innerHTML = '';
  try {
    const res = await api.analyzeMatch({ match: state.selectedMatch, riskLevel: state.riskLevel });
    if (!res.ok) {
      betList.innerHTML = `<div class="empty">${escapeHtml(res.error || 'Analysis failed')}</div>`;
      return;
    }
    state.analysis = res;
    disc.textContent = res.disclaimer;
    oddsNote.textContent = res.oddsNote || '';
    renderContext(res);
    renderBets(res.suggestions || []);
  } catch (e) {
    betList.innerHTML = `<div class="empty">${escapeHtml(e.message || String(e))}</div>`;
  }
}

function renderContext(res) {
  const c = res.context || {};
  const items = [
    { h: 'Home form', p: formLine(c.homeForm) },
    { h: 'Away form', p: formLine(c.awayForm) },
    { h: 'Home table', p: standingLine(c.homeStanding) },
    { h: 'Away table', p: standingLine(c.awayStanding) },
    { h: 'H2H', p: h2hLine(c.h2h) },
    { h: 'Lineups', p: c.lineupsNote || 'n/a' },
    { h: 'Injuries', p: res.injuriesNote || 'Free injury lists are not available.' },
    { h: 'Data source', p: c.source || 'n/a' }
  ];
  const grid = document.getElementById('context-grid');
  grid.innerHTML = items
    .map(
      (i) => `<div class="ctx"><h4>${escapeHtml(i.h)}</h4><p>${escapeHtml(i.p)}</p></div>`
    )
    .join('');
}

function formLine(f) {
  if (!f || !f.played) return 'No recent finished sample in cache yet';
  return `Last ${f.played}: ${f.sequence || '—'} · ${f.pts} pts · GF/GA ${f.gf}/${f.ga}`;
}

function standingLine(s) {
  if (!s) return 'Standing not in season table sample';
  return `#${s.rank} · ${s.points} pts · GD ${s.goalDiff ?? '—'}`;
}

function h2hLine(h2h) {
  if (!h2h || !h2h.length) return 'No recent H2H in season data';
  return h2h
    .slice(0, 3)
    .map((x) => (x.score ? `${x.home} ${x.score} ${x.away}` : JSON.stringify(x).slice(0, 40)))
    .join(' · ');
}

function renderBets(suggestions) {
  const list = document.getElementById('bet-list');
  list.innerHTML = '';
  if (!suggestions.length) {
    list.innerHTML = '<div class="empty">No suggestions for this risk band.</div>';
    return;
  }
  for (const s of suggestions) {
    const row = document.createElement('div');
    row.className = 'bet-row';
    const oddsText =
      s.oddsDisplay != null
        ? `Book ${s.oddsDisplay}`
        : `Fair ${s.modelFairOdds ?? '—'} (model)`;
    row.innerHTML = `
      <div class="bet-main">
        <div class="market">${escapeHtml(s.market)}</div>
        <div class="selection">${escapeHtml(s.selection)}</div>
        <div class="reason">${escapeHtml(s.reasoning)}</div>
        <div class="reason" style="margin-top:0.25rem">${escapeHtml(s.oddsNote || '')}</div>
      </div>
      <div class="bet-stats">
        <div class="prob">${s.probability}%</div>
        <div class="odds">${escapeHtml(oddsText)}</div>
      </div>
      <button class="btn primary">Add</button>
    `;
    row.querySelector('button').addEventListener('click', async (e) => {
      e.stopPropagation();
      await api.addToCoupon(s);
      await refreshCoupon();
      const btn = row.querySelector('button');
      btn.textContent = 'Added';
      btn.disabled = true;
    });
    list.appendChild(row);
  }
}

async function refreshCoupon() {
  state.coupon = await api.getCoupon();
  document.getElementById('coupon-count').textContent = String(state.coupon.length);
}

function renderCoupon() {
  const list = document.getElementById('coupon-list');
  const summary = document.getElementById('coupon-summary');
  list.innerHTML = '';
  if (!state.coupon.length) {
    list.innerHTML = '<div class="empty">Coupon is empty. Add bets from Analyze.</div>';
    summary.classList.add('hidden');
    return;
  }
  let combined = 1;
  for (const b of state.coupon) {
    const p = (b.probabilityRaw != null ? b.probabilityRaw : b.probability / 100) || 0;
    combined *= p;
    const row = document.createElement('div');
    row.className = 'bet-row';
    row.innerHTML = `
      <div class="bet-main">
        <div class="market">${escapeHtml(b.matchLabel || '')}</div>
        <div class="selection">${escapeHtml(b.market)} — ${escapeHtml(b.selection)}</div>
        <div class="reason">${escapeHtml(b.reasoning || '')}</div>
      </div>
      <div class="bet-stats">
        <div class="prob">${b.probability}%</div>
        <div class="odds">Fair ${b.modelFairOdds ?? '—'}</div>
      </div>
      <button class="btn ghost danger">Remove</button>
    `;
    row.querySelector('button').addEventListener('click', async () => {
      await api.removeFromCoupon(b.id);
      await refreshCoupon();
      renderCoupon();
    });
    list.appendChild(row);
  }
  summary.classList.remove('hidden');
  const fair = combined > 0 ? (Math.round((1 / combined) * 100) / 100) : null;
  summary.innerHTML = `
    <strong>${state.coupon.length} selections</strong><br/>
    Naive combined probability ≈ <strong>${(combined * 100).toFixed(2)}%</strong>
    · model parlay fair odds ≈ <strong>${fair ?? '—'}</strong><br/>
    <span class="tiny">Independent-event approximation only — real bookmaker parlays include margin and correlation.</span>
  `;
}

function bindSetup() {
  document.getElementById('btn-save-keys').addEventListener('click', async () => {
    const highlightly = document.getElementById('key-highlightly').value.trim();
    const oddsApi = document.getElementById('key-odds').value.trim();
    await api.saveKeys({ highlightly, oddsApi });
    await refreshMeta();
    renderCapabilities();
    renderSportGrid();
    const msg = document.getElementById('keys-saved');
    msg.textContent = 'Keys saved locally.';
    msg.className = 'status-line ok';
  });
  document.getElementById('btn-test-highlightly').addEventListener('click', async () => {
    const highlightly = document.getElementById('key-highlightly').value.trim();
    if (highlightly) await api.saveKeys({ highlightly });
    const res = await api.testHighlightly();
    const el = document.getElementById('test-highlightly-msg');
    el.textContent = res.message;
    el.className = `status-line ${res.ok ? 'ok' : 'err'}`;
  });
  document.getElementById('btn-test-odds').addEventListener('click', async () => {
    const oddsApi = document.getElementById('key-odds').value.trim();
    if (oddsApi) await api.saveKeys({ oddsApi });
    const res = await api.testOddsApi();
    const el = document.getElementById('test-odds-msg');
    el.textContent = res.message;
    el.className = `status-line ${res.ok ? 'ok' : 'err'}`;
  });
  document.querySelectorAll('.ext').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      api.openExternal(a.dataset.url);
    });
  });
  document.getElementById('btn-clear-coupon').addEventListener('click', async () => {
    await api.clearCoupon();
    await refreshCoupon();
    renderCoupon();
  });
}

function fillSetupForm() {
  document.getElementById('key-highlightly').value = state.keys?.highlightly || '';
  document.getElementById('key-odds').value = state.keys?.oddsApi || '';
}

function bindProfile() {
  document.getElementById('btn-save-profile').addEventListener('click', async () => {
    const displayName = document.getElementById('profile-name').value.trim() || 'Analyst';
    const homeCountry = document.getElementById('profile-country').value.trim() || 'Germany';
    state.profile = await api.saveProfile({ displayName, homeCountry });
    renderProfileChip();
    const msg = document.getElementById('profile-saved');
    msg.textContent = 'Profile saved on this PC.';
    msg.className = 'status-line ok';
  });
}

function fillProfileForm() {
  document.getElementById('profile-name').value = state.profile?.displayName || '';
  document.getElementById('profile-country').value = state.profile?.homeCountry || '';
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

init().catch((e) => {
  document.body.innerHTML = `<pre style="color:#f07178;padding:2rem">${escapeHtml(e.stack || e.message || e)}</pre>`;
});
