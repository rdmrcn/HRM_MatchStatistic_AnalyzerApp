/**
 * History entries for played kombins + auto/manual settlement helpers.
 */

const {
  openLigaGet,
  highlightlyGet,
  pandascoreGet,
  nhlGet,
  seasonYearForOpenLiga
} = require('./providers');
const { findLeague } = require('../data/catalog');
const { matchHasStarted, nhlTeamName } = require('./matches');

const RISK = {
  1: 'safe',
  2: 'moderate',
  3: 'bold',
  4: 'longshot'
};

function riskKey(level) {
  return RISK[Number(level)] || null;
}

function newId() {
  return `h_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

function legOdds(leg) {
  const n = Number(leg.cartOdds != null ? leg.cartOdds : leg.oddsDisplay != null ? leg.oddsDisplay : leg.modelFairOdds);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function comboOdds(legs) {
  let o = 1;
  for (const leg of legs) {
    const odd = legOdds(leg);
    if (odd <= 0) return 0;
    o *= odd;
  }
  return Math.round(o * 1000) / 1000;
}

function dominantRiskLevel(legs) {
  const counts = {};
  for (const leg of legs) {
    const r = Number(leg.riskLevel);
    if (!r) continue;
    counts[r] = (counts[r] || 0) + 1;
  }
  const keys = Object.keys(counts);
  if (!keys.length) return null;
  keys.sort((a, b) => counts[b] - counts[a] || Number(a) - Number(b));
  return Number(keys[0]);
}

function playableLegs(legs) {
  return (legs || []).filter(
    (b) =>
      !matchHasStarted({
        kickoff: b.kickoff,
        started: b.started,
        finished: b.finished,
        notStarted: b.notStarted
      })
  );
}

function createHistoryEntry({ legs, stake, riskLevel }) {
  const stakeNum = Math.round(Number(stake) * 100) / 100;
  if (!Number.isFinite(stakeNum) || stakeNum <= 0) {
    return { ok: false, error: 'invalid_stake' };
  }
  const usable = playableLegs(legs);
  if (!usable.length) {
    return { ok: false, error: 'no_playable_legs' };
  }
  const odds = comboOdds(usable);
  if (odds <= 0) {
    return { ok: false, error: 'invalid_odds' };
  }
  const potentialPayout = Math.round(stakeNum * odds * 100) / 100;
  const potentialProfit = Math.round((potentialPayout - stakeNum) * 100) / 100;
  const risk = riskLevel != null ? Number(riskLevel) : dominantRiskLevel(usable);
  const entry = {
    id: newId(),
    createdAt: new Date().toISOString(),
    stake: stakeNum,
    currency: 'TRY',
    totalOdds: odds,
    potentialPayout,
    potentialProfit,
    riskLevel: risk,
    riskKey: riskKey(risk),
    status: 'open',
    settledAt: null,
    settleMode: null,
    settleNote: null,
    legs: usable.map((b) => ({
      id: b.id,
      matchId: b.matchId,
      matchLabel: b.matchLabel,
      home: b.home || null,
      away: b.away || null,
      market: b.market,
      selection: b.selection,
      probability: b.probability,
      cartOdds: legOdds(b),
      kickoff: b.kickoff,
      leagueId: b.leagueId || null,
      leagueName: b.leagueName || null,
      sport: b.sport || null,
      provider: b.provider || null,
      riskLevel: b.riskLevel != null ? Number(b.riskLevel) : risk,
      resultStatus: 'pending',
      finalScore: null,
      resultText: null
    }))
  };
  return { ok: true, entry };
}

function parseScore(score) {
  if (score == null) return null;
  if (typeof score === 'object') {
    const h = score.home ?? score.homeTeam ?? score.pointsTeam1;
    const a = score.away ?? score.awayTeam ?? score.pointsTeam2;
    if (h != null && a != null && Number.isFinite(Number(h)) && Number.isFinite(Number(a))) {
      return { home: Number(h), away: Number(a), text: `${h}:${a}` };
    }
  }
  const s = String(score).trim();
  const m = s.match(/(\d+)\s*[:\-–]\s*(\d+)/);
  if (!m) return null;
  return { home: Number(m[1]), away: Number(m[2]), text: `${m[1]}:${m[2]}` };
}

function evaluateLeg(leg, matchResult) {
  if (!matchResult || !matchResult.finished) {
    return { resultStatus: 'pending', finalScore: matchResult?.scoreText || null, resultText: null };
  }
  const parsed = parseScore(matchResult.score ?? matchResult.scoreText);
  const scoreText = parsed?.text || matchResult.scoreText || null;
  const market = String(leg.market || '').toLowerCase();
  const selection = String(leg.selection || '').trim();
  const selLower = selection.toLowerCase();

  // Match Winner / 1X2
  if (market.includes('match winner') || market === '1x2' || market.includes('winner')) {
    if (!parsed) return needsManual(scoreText, 'Missing final score for Match Winner');
    let outcome = 'draw';
    if (parsed.home > parsed.away) outcome = 'home';
    else if (parsed.away > parsed.home) outcome = 'away';
    const homeName = (leg.home || matchResult.home || '').toLowerCase();
    const awayName = (leg.away || matchResult.away || '').toLowerCase();
    let won = false;
    if (selLower === 'draw' || selLower === 'x' || selLower.includes('beraber')) won = outcome === 'draw';
    else if (homeName && selLower === homeName) won = outcome === 'home';
    else if (awayName && selLower === awayName) won = outcome === 'away';
    else if (selLower.includes(homeName) && homeName) won = outcome === 'home';
    else if (selLower.includes(awayName) && awayName) won = outcome === 'away';
    else return needsManual(scoreText, 'Could not map Match Winner selection');
    return {
      resultStatus: won ? 'won' : 'lost',
      finalScore: scoreText,
      resultText: won ? `Won (${scoreText})` : `Lost (${scoreText})`
    };
  }

  // Totals Over/Under N.5 (football / basketball team or match)
  const totalsMatch = selLower.match(/\b(over|under)\s+(\d+(?:\.\d+)?)\b/);
  if (market.includes('total') || totalsMatch) {
    if (!parsed) return needsManual(scoreText, 'Missing final score for Totals');
    const line = totalsMatch ? Number(totalsMatch[2]) : null;
    const side = totalsMatch ? totalsMatch[1] : selLower.includes('under') ? 'under' : selLower.includes('over') ? 'over' : null;
    if (line == null || !side) return needsManual(scoreText, 'Could not parse totals line');

    let total;
    if (market.includes('team total')) {
      const homeName = (leg.home || matchResult.home || '').toLowerCase();
      const awayName = (leg.away || matchResult.away || '').toLowerCase();
      if (selLower.includes(homeName) && homeName) total = parsed.home;
      else if (selLower.includes(awayName) && awayName) total = parsed.away;
      else return needsManual(scoreText, 'Could not map team totals side');
    } else {
      total = parsed.home + parsed.away;
    }
    const won = side === 'over' ? total > line : total < line;
    return {
      resultStatus: won ? 'won' : 'lost',
      finalScore: scoreText,
      resultText: won ? `Won (${scoreText}, total ${total})` : `Lost (${scoreText}, total ${total})`
    };
  }

  // BTTS
  if (market.includes('btts') || selLower.includes('btts')) {
    if (!parsed) return needsManual(scoreText, 'Missing final score for BTTS');
    const both = parsed.home > 0 && parsed.away > 0;
    const wantYes = selLower.includes('yes') || (selLower.includes('btts') && !selLower.includes('no'));
    const wantNo = selLower.includes('no');
    let won;
    if (wantNo) won = !both;
    else if (wantYes) won = both;
    else return needsManual(scoreText, 'Could not map BTTS selection');
    return {
      resultStatus: won ? 'won' : 'lost',
      finalScore: scoreText,
      resultText: won ? `Won (${scoreText})` : `Lost (${scoreText})`
    };
  }

  // First half / maps / other → manual preferred
  return needsManual(scoreText, 'Market needs manual settle');
}

function needsManual(scoreText, reason) {
  return {
    resultStatus: 'unknown',
    finalScore: scoreText || null,
    resultText: reason
  };
}

async function fetchOpenLigaMatch(matchId) {
  const res = await openLigaGet(`getmatchdata/${matchId}`, {
    cacheKey: `oldb-match-${matchId}`,
    maxAgeMs: 5 * 60 * 1000
  });
  if (!res.ok || !res.data) return null;
  const m = Array.isArray(res.data) ? res.data[0] : res.data;
  if (!m) return null;
  const finished =
    m.matchIsFinished === true ||
    (m.matchResults || []).some((r) => r.resultTypeID === 2 || r.resultName === 'Endergebnis');
  let scoreText = null;
  let score = null;
  if (finished && (m.matchResults || []).length) {
    const end =
      (m.matchResults || []).find((r) => r.resultTypeID === 2) || m.matchResults[m.matchResults.length - 1];
    if (end) {
      score = { home: end.pointsTeam1, away: end.pointsTeam2 };
      scoreText = `${end.pointsTeam1}:${end.pointsTeam2}`;
    }
  }
  return {
    finished: Boolean(finished),
    home: m.team1?.teamName,
    away: m.team2?.teamName,
    score,
    scoreText,
    provider: 'openligadb'
  };
}

async function fetchHighlightlyMatch(leg, apiKey) {
  if (!apiKey) return null;
  const found = leg.leagueId ? findLeague(leg.leagueId) : null;
  const league = found?.league;
  const sport = leg.sport || league?.sport || 'football';
  const host = sport === 'basketball' ? 'basketball.highlightly.net' : 'soccer.highlightly.net';

  // Try direct id endpoint first
  const byId = await highlightlyGet(host, `/matches/${encodeURIComponent(leg.matchId)}`, apiKey);
  if (byId.ok && byId.data) {
    return mapHighlightlyResult(byId.data);
  }

  // Fallback: league+date around kickoff
  if (!league) return null;
  const day = leg.kickoff ? String(leg.kickoff).slice(0, 10) : null;
  if (!day) return null;
  const params = new URLSearchParams({
    leagueName: league.highlightlyName || league.name,
    date: day,
    timezone: 'Europe/Istanbul',
    limit: '100'
  });
  const res = await highlightlyGet(host, `/matches?${params}`, apiKey);
  if (!res.ok) return null;
  const list = normalizeList(res.data);
  const hit =
    list.find((m) => String(m.id || m.matchId || m.fixture?.id) === String(leg.matchId)) ||
    list.find((m) => {
      const home = m.homeTeam?.name || m.home?.name || m.teams?.home?.name || '';
      const away = m.awayTeam?.name || m.away?.name || m.teams?.away?.name || '';
      return (
        leg.home &&
        leg.away &&
        home.toLowerCase().includes(String(leg.home).toLowerCase().slice(0, 6)) &&
        away.toLowerCase().includes(String(leg.away).toLowerCase().slice(0, 6))
      );
    });
  return hit ? mapHighlightlyResult(hit) : null;
}

function normalizeList(data) {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.data)) return data.data;
  if (Array.isArray(data.matches)) return data.matches;
  if (Array.isArray(data.response)) return data.response;
  return [];
}

function mapHighlightlyResult(m) {
  const status = (
    m.state?.description ||
    m.status?.long ||
    m.status?.short ||
    m.status ||
    m.fixture?.status?.long ||
    ''
  )
    .toString()
    .toLowerCase();
  const finished =
    status.includes('finished') ||
    status === 'ft' ||
    status === 'aet' ||
    status === 'pen' ||
    status.includes('awarded');
  const scoreRaw = m.state?.score?.current || m.score?.fulltime || m.score || null;
  const parsed = parseScore(scoreRaw);
  return {
    finished,
    home: m.homeTeam?.name || m.home?.name || m.teams?.home?.name,
    away: m.awayTeam?.name || m.away?.name || m.teams?.away?.name,
    score: parsed,
    scoreText: parsed?.text || (typeof scoreRaw === 'string' ? scoreRaw : null),
    provider: 'highlightly'
  };
}

async function fetchNhlMatch(leg) {
  const day = leg.kickoff ? String(leg.kickoff).slice(0, 10) : null;
  // Try score by kickoff day (UTC), then ±1 day for timezone edges
  const days = [];
  if (day) {
    days.push(day);
    const base = new Date(`${day}T12:00:00Z`);
    if (!Number.isNaN(base.getTime())) {
      const prev = new Date(base.getTime() - 86400000).toISOString().slice(0, 10);
      const next = new Date(base.getTime() + 86400000).toISOString().slice(0, 10);
      days.push(prev, next);
    }
  }
  for (const d of days) {
    const res = await nhlGet(`score/${d}`, {
      cacheKey: `nhl-score-${d}`,
      maxAgeMs: 5 * 60 * 1000
    });
    if (!res.ok) continue;
    const list = Array.isArray(res.data?.games) ? res.data.games : [];
    const hit =
      list.find((g) => String(g.id) === String(leg.matchId)) ||
      list.find((g) => {
        const home = nhlTeamName(g.homeTeam).toLowerCase();
        const away = nhlTeamName(g.awayTeam).toLowerCase();
        return (
          leg.home &&
          leg.away &&
          home.includes(String(leg.home).toLowerCase().slice(0, 6)) &&
          away.includes(String(leg.away).toLowerCase().slice(0, 6))
        );
      });
    if (!hit) continue;
    const state = String(hit.gameState || '').toUpperCase();
    const finished = state === 'OFF' || state === 'FINAL' || state === 'OFFICIAL';
    const hs = hit.homeTeam?.score;
    const as = hit.awayTeam?.score;
    const score =
      hs != null && as != null ? { home: Number(hs), away: Number(as) } : null;
    return {
      finished,
      home: nhlTeamName(hit.homeTeam),
      away: nhlTeamName(hit.awayTeam),
      score,
      scoreText: score ? `${score.home}:${score.away}` : null,
      provider: 'nhlapi'
    };
  }
  return null;
}

async function fetchPandascoreMatch(matchId, apiKey) {
  if (!apiKey) return null;
  const res = await pandascoreGet(`/csgo/matches/${encodeURIComponent(matchId)}`, apiKey);
  if (!res.ok || !res.data) return null;
  const m = res.data;
  const status = (m.status || '').toLowerCase();
  const finished = status === 'finished' || status === 'canceled' || status === 'cancelled' || m.forfeit === true;
  const opponents = m.opponents || [];
  const home = opponents[0]?.opponent?.name;
  const away = opponents[1]?.opponent?.name;
  let score = null;
  let scoreText = null;
  if (Array.isArray(m.results) && m.results.length >= 2) {
    // results often keyed by team id
    const scores = m.results.map((r) => r.score);
    if (scores.length >= 2) {
      score = { home: scores[0], away: scores[1] };
      scoreText = `${scores[0]}:${scores[1]}`;
    }
  }
  return { finished, home, away, score, scoreText, provider: 'pandascore' };
}

async function fetchMatchResult(leg, keys = {}) {
  const provider = leg.provider || (leg.leagueId ? findLeague(leg.leagueId)?.league?.provider : null);
  if (provider === 'nhlapi' || leg.sport === 'hockey' || leg.sport === 'icehockey') {
    const r = await fetchNhlMatch(leg);
    if (r) return r;
  }
  if (provider === 'openligadb' || (!provider && /^\d+$/.test(String(leg.matchId || '')))) {
    const r = await fetchOpenLigaMatch(leg.matchId);
    if (r) return r;
  }
  if (provider === 'pandascore' || leg.sport === 'esports') {
    const r = await fetchPandascoreMatch(leg.matchId, keys.pandascore);
    if (r) return r;
  }
  if (provider === 'highlightly' || keys.highlightly) {
    const r = await fetchHighlightlyMatch(leg, keys.highlightly);
    if (r) return r;
  }
  // Last resort OpenLiga by id
  if (/^\d+$/.test(String(leg.matchId || ''))) {
    return fetchOpenLigaMatch(leg.matchId);
  }
  return null;
}

async function settleEntry(entry, keys = {}) {
  if (!entry || entry.status === 'won' || entry.status === 'lost') {
    return { entry, changed: false };
  }
  const legs = [];
  let changed = false;
  let anyPendingMatch = false;
  let anyUnknown = false;

  for (const leg of entry.legs || []) {
    if (leg.resultStatus === 'won' || leg.resultStatus === 'lost') {
      legs.push(leg);
      continue;
    }
    const matchResult = await fetchMatchResult(leg, keys);
    if (!matchResult) {
      anyPendingMatch = true;
      legs.push({ ...leg, resultStatus: leg.resultStatus || 'pending' });
      continue;
    }
    if (!matchResult.finished) {
      anyPendingMatch = true;
      legs.push({
        ...leg,
        finalScore: matchResult.scoreText || leg.finalScore,
        resultStatus: 'pending'
      });
      continue;
    }
    const evaled = evaluateLeg(leg, matchResult);
    if (evaled.resultStatus !== leg.resultStatus || evaled.finalScore !== leg.finalScore) changed = true;
    if (evaled.resultStatus === 'unknown') anyUnknown = true;
    if (evaled.resultStatus === 'pending') anyPendingMatch = true;
    legs.push({ ...leg, ...evaled });
  }

  let status = entry.status;
  let settleMode = entry.settleMode;
  let settledAt = entry.settledAt;
  let settleNote = entry.settleNote;

  const allResolved = legs.every((l) => l.resultStatus === 'won' || l.resultStatus === 'lost');
  if (allResolved && !anyPendingMatch) {
    const won = legs.every((l) => l.resultStatus === 'won');
    status = won ? 'won' : 'lost';
    settleMode = 'auto';
    settledAt = new Date().toISOString();
    settleNote = won
      ? 'All legs won'
      : `Lost legs: ${legs
          .filter((l) => l.resultStatus === 'lost')
          .map((l) => l.selection)
          .join(', ')}`;
    changed = true;
  } else if (anyUnknown && !anyPendingMatch) {
    status = 'pending';
    settleNote = 'Needs manual settle for unresolved market(s)';
    if (entry.status !== 'pending') changed = true;
  } else if (anyPendingMatch) {
    status = 'open';
  }

  return {
    entry: {
      ...entry,
      legs,
      status,
      settleMode,
      settledAt,
      settleNote
    },
    changed
  };
}

function manualSettleEntry(entry, outcome, note) {
  if (!entry) return { ok: false, error: 'missing' };
  if (outcome !== 'won' && outcome !== 'lost') return { ok: false, error: 'invalid_outcome' };
  const legs = (entry.legs || []).map((l) => {
    if (l.resultStatus === 'won' || l.resultStatus === 'lost') return l;
    return {
      ...l,
      resultStatus: outcome === 'won' ? 'won' : 'lost',
      resultText: note || (outcome === 'won' ? 'Manual: won' : 'Manual: lost')
    };
  });
  // If marking whole combo lost but some legs already won, keep them; only unresolved → lost
  // Actually: whole kombin won only if every leg won. Manual whole-entry settle applies to unresolved.
  const finalLegs =
    outcome === 'won'
      ? (entry.legs || []).map((l) => ({
          ...l,
          resultStatus: 'won',
          resultText: l.resultText || note || 'Manual: won'
        }))
      : (entry.legs || []).map((l) => {
          if (l.resultStatus === 'won') return l;
          return {
            ...l,
            resultStatus: 'lost',
            resultText: l.resultStatus === 'lost' ? l.resultText : note || 'Manual: lost'
          };
        });

  const allWon = finalLegs.every((l) => l.resultStatus === 'won');
  return {
    ok: true,
    entry: {
      ...entry,
      legs: outcome === 'won' ? finalLegs : finalLegs,
      status: allWon ? 'won' : 'lost',
      settleMode: 'manual',
      settledAt: new Date().toISOString(),
      settleNote: note || (allWon ? 'Manual settle: won' : 'Manual settle: lost')
    }
  };
}

function computeTrustStats(history) {
  const list = Array.isArray(history) ? history : [];
  const settled = list.filter((e) => e.status === 'won' || e.status === 'lost');
  const wins = settled.filter((e) => e.status === 'won').length;
  const losses = settled.filter((e) => e.status === 'lost').length;
  const sample = settled.length;
  const hitRate = sample ? wins / sample : null;

  const byRisk = {};
  for (const level of [1, 2, 3, 4]) {
    const subset = settled.filter((e) => Number(e.riskLevel) === level);
    const w = subset.filter((e) => e.status === 'won').length;
    const l = subset.filter((e) => e.status === 'lost').length;
    const n = subset.length;
    byRisk[level] = {
      level,
      key: riskKey(level),
      wins: w,
      losses: l,
      sample: n,
      hitRate: n ? w / n : null
    };
  }

  const moderate = byRisk[2];
  const target = 0.7; // 7/10 performance target — not a guarantee
  const moderateRate = moderate.hitRate;
  let trustTone = 'empty';
  if (moderate.sample === 0) trustTone = 'empty';
  else if (moderate.sample < 5) trustTone = 'thin';
  else if (moderateRate >= target) trustTone = 'green';
  else if (moderateRate >= target - 0.15) trustTone = 'amber';
  else trustTone = 'red';

  return {
    overall: { wins, losses, sample, hitRate },
    byRisk,
    moderate: {
      ...moderate,
      targetRate: target,
      targetLabel: '7/10',
      trustTone,
      // progress toward 7/10 bar using last-or-overall rate, capped 0-1 for UI
      barValue: moderateRate == null ? 0 : Math.min(1, moderateRate / target)
    },
    openCount: list.filter((e) => e.status === 'open' || e.status === 'pending').length
  };
}

async function settleAll(history, keys = {}) {
  const list = Array.isArray(history) ? [...history] : [];
  let anyChanged = false;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (e.status === 'won' || e.status === 'lost') continue;
    const { entry, changed } = await settleEntry(e, keys);
    if (changed) {
      list[i] = entry;
      anyChanged = true;
    } else {
      list[i] = entry;
    }
  }
  return { history: list, changed: anyChanged };
}

module.exports = {
  createHistoryEntry,
  playableLegs,
  comboOdds,
  settleEntry,
  settleAll,
  manualSettleEntry,
  computeTrustStats,
  evaluateLeg,
  fetchMatchResult,
  riskKey,
  // exported for tests / scripts
  seasonYearForOpenLiga
};
