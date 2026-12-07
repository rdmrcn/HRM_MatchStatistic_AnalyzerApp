const { findLeague } = require('../data/catalog');
const { openLigaGet, highlightlyGet, oddsApiGet, nhlGet, seasonYearForOpenLiga } = require('./providers');
const { t } = require('../i18n/messages');
const { candidatesForSport } = require('./model/markets');
const { buildMatchStrength, restDays } = require('./model/strength');
const { enrichContext } = require('./model');
const { nhlTeamName } = require('./matches');

/**
 * Win-rate-first risk bands (probability on [0,1]).
 * Safe is the default hobby mode; Moderate is the stretch.
 * Bold / Longshot are research / low hit-rate only — not padded into Safe.
 */
const RISK_THRESHOLDS = {
  1: { min: 0.65, max: 1.01, maxItems: 3, fill: false, minDataScore: 1.5 },
  2: { min: 0.52, max: 0.68, maxItems: 3, fill: false, minDataScore: 1.0 },
  3: { min: 0.3, max: 0.5, maxItems: 4, fill: true, minDataScore: 0 },
  4: { min: 0, max: 0.32, maxItems: 4, fill: true, minDataScore: 0 }
};

/**
 * Suggested tab segments — mapped onto the tightened win-rate bands (do not loosen).
 * Safe → RISK 1; Medium → Moderate (RISK 2); Medium-Hard sits between Moderate floor
 * and Bold; Hard ≈ Bold/Longshot (research / low win-rate).
 * History Moderate 7/10 scorecard applies to Medium + Medium-Hard (historyRiskLevel 2).
 */
const SUGGESTED_BANDS = {
  safe: {
    id: 'safe',
    key: 'safe',
    riskLevel: 1,
    historyRiskLevel: 1,
    min: RISK_THRESHOLDS[1].min,
    max: RISK_THRESHOLDS[1].max,
    maxItems: 8,
    perMatch: 1,
    fill: false,
    minDataScore: RISK_THRESHOLDS[1].minDataScore,
    defaultThreshold: RISK_THRESHOLDS[1].min,
    research: false
  },
  medium: {
    id: 'medium',
    key: 'medium',
    riskLevel: 2,
    historyRiskLevel: 2,
    min: RISK_THRESHOLDS[2].min,
    max: RISK_THRESHOLDS[2].max,
    maxItems: 8,
    perMatch: 1,
    fill: false,
    minDataScore: RISK_THRESHOLDS[2].minDataScore,
    defaultThreshold: RISK_THRESHOLDS[2].min,
    research: false
  },
  mediumHard: {
    id: 'mediumHard',
    key: 'mediumHard',
    riskLevel: 2,
    historyRiskLevel: 2,
    min: 0.4,
    max: RISK_THRESHOLDS[2].min,
    maxItems: 8,
    perMatch: 2,
    fill: false,
    minDataScore: 0.5,
    defaultThreshold: 0.4,
    research: false
  },
  hard: {
    id: 'hard',
    key: 'hard',
    riskLevel: 3,
    historyRiskLevel: 3,
    min: 0,
    max: RISK_THRESHOLDS[3].max,
    maxItems: 10,
    perMatch: 2,
    fill: true,
    minDataScore: 0,
    defaultThreshold: null,
    research: true
  }
};

const SUGGESTED_BAND_ORDER = ['safe', 'medium', 'mediumHard', 'hard'];

/** Cart “only add if probability ≥ X” presets aligned with Safe / Moderate. */
const CART_PROB_PRESETS = {
  off: null,
  safe: 0.65,
  moderate: 0.52
};

const RISK_LEVELS = [
  {
    id: 1,
    key: 'safe',
    label: 'Safe',
    blurb: 'Default. Highest-confidence, win-rate-first picks. Never “no risk”.'
  },
  {
    id: 2,
    key: 'moderate',
    label: 'Moderate',
    blurb: 'Stretch band — still high confidence, slightly lower hit rate than Safe.'
  },
  {
    id: 3,
    key: 'bold',
    label: 'Bold',
    blurb: 'Low win-rate / research only — not for hobby hit-rate goals.'
  },
  {
    id: 4,
    key: 'longshot',
    label: 'Longshot',
    blurb: 'Very low win-rate / research only — flashy prices, few hits.'
  }
];

function riskLevelsForLocale(locale) {
  return [
    { id: 1, key: 'safe', label: t(locale, 'riskSafe'), blurb: t(locale, 'riskSafeBlurb') },
    { id: 2, key: 'moderate', label: t(locale, 'riskModerate'), blurb: t(locale, 'riskModerateBlurb') },
    { id: 3, key: 'bold', label: t(locale, 'riskBold'), blurb: t(locale, 'riskBoldBlurb') },
    { id: 4, key: 'longshot', label: t(locale, 'riskLongshot'), blurb: t(locale, 'riskLongshotBlurb') }
  ];
}

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function fairOdds(p) {
  if (!p || p <= 0) return null;
  return Math.round((1 / p) * 100) / 100;
}

async function loadOpenLigaContext(match, league) {
  const season = seasonYearForOpenLiga();
  const shortcut = league.shortcut;
  const seasonRes = await openLigaGet(`getmatchdata/${shortcut}/${season}`, {
    cacheKey: `oldb-season-${shortcut}-${season}`,
    maxAgeMs: 6 * 60 * 60 * 1000
  });
  const tableRes = await openLigaGet(`getbltable/${shortcut}/${season}`, {
    cacheKey: `oldb-table-${shortcut}-${season}`,
    maxAgeMs: 6 * 60 * 60 * 1000
  });

  const all = Array.isArray(seasonRes.data) ? seasonRes.data : [];
  const table = Array.isArray(tableRes.data) ? tableRes.data : [];

  const homeId = match.homeId;
  const awayId = match.awayId;

  const teamForm = (teamId, { homeOnly = false, awayOnly = false } = {}) => {
    const played = all
      .filter((m) => {
        if (!m.matchIsFinished) return false;
        const isHome = m.team1?.teamId === teamId;
        const isAway = m.team2?.teamId === teamId;
        if (!isHome && !isAway) return false;
        if (homeOnly && !isHome) return false;
        if (awayOnly && !isAway) return false;
        return true;
      })
      .sort((a, b) => new Date(b.matchDateTimeUTC || b.matchDateTime) - new Date(a.matchDateTimeUTC || a.matchDateTime))
      .slice(0, 5);
    let pts = 0;
    let gf = 0;
    let ga = 0;
    const sequence = [];
    for (const m of played) {
      const end = (m.matchResults || []).find((r) => r.resultTypeID === 2) || m.matchResults?.[m.matchResults.length - 1];
      if (!end) continue;
      const home = m.team1?.teamId === teamId;
      const forG = home ? end.pointsTeam1 : end.pointsTeam2;
      const ag = home ? end.pointsTeam2 : end.pointsTeam1;
      gf += forG;
      ga += ag;
      if (forG > ag) {
        pts += 3;
        sequence.push('W');
      } else if (forG === ag) {
        pts += 1;
        sequence.push('D');
      } else sequence.push('L');
    }
    return { played: played.length, pts, gf, ga, sequence: sequence.join('') };
  };

  const standing = (teamId) => {
    const row = table.find((t) => t.teamInfoId === teamId || t.teamId === teamId);
    if (!row) return null;
    // OpenLiga table rows rarely expose home/away splits — leave null gracefully.
    return {
      rank: row.points !== undefined ? table.indexOf(row) + 1 : null,
      points: row.points,
      played: row.matches,
      goalDiff: row.goalDiff ?? row.goals - row.opponentGoals,
      goals: row.goals,
      against: row.opponentGoals,
      name: row.teamName,
      homePlayed: null,
      awayPlayed: null
    };
  };

  const h2h = all
    .filter(
      (m) =>
        m.matchIsFinished &&
        ((m.team1?.teamId === homeId && m.team2?.teamId === awayId) ||
          (m.team1?.teamId === awayId && m.team2?.teamId === homeId))
    )
    .sort((a, b) => new Date(b.matchDateTimeUTC || b.matchDateTime) - new Date(a.matchDateTimeUTC || a.matchDateTime))
    .slice(0, 6)
    .map((m) => {
      const end = (m.matchResults || []).find((r) => r.resultTypeID === 2) || m.matchResults?.[m.matchResults.length - 1];
      return {
        date: m.matchDateTimeUTC || m.matchDateTime,
        home: m.team1?.teamName,
        away: m.team2?.teamName,
        score: end ? `${end.pointsTeam1}:${end.pointsTeam2}` : '?'
      };
    });

  let lineups = null;
  let lineupsNote = 'Lineups not published yet for this match (OpenLigaDB).';
  try {
    const detail = await openLigaGet(`getmatchdata/${match.id}`, {
      cacheKey: `oldb-match-${match.id}`,
      maxAgeMs: 30 * 60 * 1000
    });
    if (detail.ok && detail.data) {
      const d = Array.isArray(detail.data) ? detail.data[0] : detail.data;
      if (d?.lineups || d?.team1?.lineup) {
        lineups = d.lineups || { home: d.team1?.lineup, away: d.team2?.lineup };
        lineupsNote = 'Lineup data found in OpenLigaDB match detail.';
      }
    }
  } catch {
    // keep default note
  }

  const lastHome = all
    .filter((m) => m.matchIsFinished && (m.team1?.teamId === homeId || m.team2?.teamId === homeId))
    .sort((a, b) => new Date(b.matchDateTimeUTC || b.matchDateTime) - new Date(a.matchDateTimeUTC || a.matchDateTime))[0];
  const lastAway = all
    .filter((m) => m.matchIsFinished && (m.team1?.teamId === awayId || m.team2?.teamId === awayId))
    .sort((a, b) => new Date(b.matchDateTimeUTC || b.matchDateTime) - new Date(a.matchDateTimeUTC || a.matchDateTime))[0];

  return {
    sport: 'football',
    homeForm: teamForm(homeId),
    awayForm: teamForm(awayId),
    homeStanding: standing(homeId),
    awayStanding: standing(awayId),
    h2h,
    tableSize: table.length,
    lineups,
    lineupsNote,
    homeRestDays: restDays(lastHome?.matchDateTimeUTC || lastHome?.matchDateTime, match.kickoff),
    awayRestDays: restDays(lastAway?.matchDateTimeUTC || lastAway?.matchDateTime, match.kickoff),
    injuries: null,
    source: 'openligadb'
  };
}

async function loadHighlightlyContext(match, league, apiKey) {
  const host = (league.sport || 'football') === 'basketball' ? 'basketball.highlightly.net' : 'soccer.highlightly.net';
  const notes = [];
  let form = null;
  let standings = null;
  let h2h = null;
  let lineups = null;

  const tryGet = async (path) => {
    const res = await highlightlyGet(host, path, apiKey);
    if (!res.ok) {
      notes.push(`${path}: ${res.error}`);
      return null;
    }
    return res.data;
  };

  standings = await tryGet(`/standings?league=${encodeURIComponent(league.highlightlyId || league.name)}`);
  form = await tryGet(`/form?team=${encodeURIComponent(match.home)}`);
  const awayFormRaw = await tryGet(`/form?team=${encodeURIComponent(match.away)}`);
  h2h = await tryGet(`/head-2-head?home=${encodeURIComponent(match.home)}&away=${encodeURIComponent(match.away)}`);
  lineups = await tryGet(`/lineups?matchId=${encodeURIComponent(match.id)}`);

  const homeStanding = pickStandingRow(standings, match.home);
  const awayStanding = pickStandingRow(standings, match.away);

  return {
    sport: league.sport || 'football',
    homeForm: summarizeGenericForm(form, match.home),
    awayForm: summarizeGenericForm(awayFormRaw, match.away),
    homeStanding,
    awayStanding,
    h2h: Array.isArray(h2h) ? h2h.slice(0, 6) : h2h?.matches?.slice?.(0, 6) || [],
    tableSize: Array.isArray(standings) ? standings.length : standings?.standings?.length || 18,
    lineups,
    lineupsNote: lineups
      ? 'Lineups from Highlightly (when published).'
      : 'Lineups not available yet for this match.',
    standingsRaw: standings,
    homeRestDays: null,
    awayRestDays: null,
    injuries: null,
    notes,
    source: 'highlightly'
  };
}

function pickStandingRow(standings, teamName) {
  const list = Array.isArray(standings)
    ? standings
    : standings?.standings || standings?.response || standings?.data || [];
  if (!Array.isArray(list) || !teamName) return null;
  const want = String(teamName).toLowerCase();
  const row = list.find((r) => {
    const n = r.teamName || r.team?.name || r.name || '';
    return String(n).toLowerCase().includes(want.slice(0, 6)) || want.includes(String(n).toLowerCase().slice(0, 6));
  });
  if (!row) return null;
  return {
    rank: row.rank || row.position || row.overall?.position || null,
    points: row.points ?? row.overall?.points,
    played: row.played ?? row.gamesPlayed ?? row.overall?.played,
    goalDiff: row.goalDiff ?? row.goalsDiff ?? row.overall?.goalDifference,
    goals: row.goals ?? row.goalsFor ?? row.overall?.goalsFor,
    against: row.against ?? row.goalsAgainst ?? row.overall?.goalsAgainst,
    name: row.teamName || row.team?.name || row.name
  };
}

function summarizeGenericForm(form, teamName) {
  if (!form) return { played: 0, pts: 0, gf: 0, ga: 0, sequence: '' };
  const seq = form.form || form.sequence || form.last5 || '';
  const sequence = typeof seq === 'string' ? seq : Array.isArray(seq) ? seq.join('') : '';
  let pts = 0;
  let gf = form.goalsFor ?? form.gf ?? 0;
  let ga = form.goalsAgainst ?? form.ga ?? 0;
  for (const ch of sequence.toUpperCase()) {
    if (ch === 'W') pts += 3;
    else if (ch === 'D') pts += 1;
  }
  return { played: sequence.length, pts, gf, ga, sequence, teamName };
}

async function loadNhlContext(match) {
  const standingsRes = await nhlGet('standings/now', {
    cacheKey: 'nhl-standings-now',
    maxAgeMs: 3 * 60 * 60 * 1000
  });
  const rows = Array.isArray(standingsRes.data?.standings) ? standingsRes.data.standings : [];
  const tableSize = rows.length || 32;

  const findRow = (abbrev, name) => {
    const ab = String(abbrev || '').toUpperCase();
    const want = String(name || '').toLowerCase();
    return (
      rows.find((r) => String(r.teamAbbrev?.default || r.teamAbbrev || '').toUpperCase() === ab) ||
      rows.find((r) => {
        const n = r.teamName?.default || r.teamName || '';
        return String(n).toLowerCase().includes(want.slice(0, 6)) || want.includes(String(n).toLowerCase().slice(0, 6));
      }) ||
      null
    );
  };

  const mapStanding = (row) => {
    if (!row) return null;
    return {
      rank: row.leagueSequence || null,
      points: row.points,
      played: row.gamesPlayed,
      goalDiff: row.goalDifferential,
      goals: row.goalFor,
      against: row.goalAgainst,
      name: row.teamName?.default || row.teamName,
      hockey: true,
      homePlayed: row.homeGamesPlayed,
      homeWins: row.homeWins,
      homePoints: row.homePoints,
      awayPlayed: row.roadGamesPlayed,
      awayWins: row.roadWins,
      awayPoints: row.roadPoints,
      l10: `${row.l10Wins || 0}-${row.l10Losses || 0}-${row.l10OtLosses || 0}`,
      streak: row.streakCode ? `${row.streakCode}${row.streakCount || ''}` : null
    };
  };

  const homeRow = findRow(match.homeAbbrev, match.home);
  const awayRow = findRow(match.awayAbbrev, match.away);
  const homeStanding = mapStanding(homeRow);
  const awayStanding = mapStanding(awayRow);

  const formFromL10 = (row) => {
    if (!row) return { played: 0, pts: 0, gf: 0, ga: 0, sequence: '', hockey: true };
    const w = row.l10Wins || 0;
    const l = row.l10Losses || 0;
    const otl = row.l10OtLosses || 0;
    const played = row.l10GamesPlayed || w + l + otl;
    const pts = (row.l10Points != null ? row.l10Points : w * 2 + otl) || 0;
    const seq = `${'W'.repeat(w)}${'O'.repeat(otl)}${'L'.repeat(l)}`.slice(0, 10);
    return {
      played,
      pts,
      gf: row.l10GoalsFor || 0,
      ga: row.l10GoalsAgainst || 0,
      sequence: seq || row.streakCode || '',
      hockey: true
    };
  };

  // Club schedules for H2H + rest days
  const homeAb = match.homeAbbrev || homeRow?.teamAbbrev?.default;
  const awayAb = match.awayAbbrev || awayRow?.teamAbbrev?.default;
  let h2h = [];
  let homeRestDays = null;
  let awayRestDays = null;

  const loadClub = async (abbrev) => {
    if (!abbrev) return [];
    const res = await nhlGet(`club-schedule-season/${abbrev}/now`, {
      cacheKey: `nhl-club-${abbrev}`,
      maxAgeMs: 6 * 60 * 60 * 1000
    });
    return Array.isArray(res.data?.games) ? res.data.games : [];
  };

  const homeGames = await loadClub(homeAb);
  const awayGames = await loadClub(awayAb);

  const finishedHome = homeGames
    .filter((g) => String(g.gameState || '').toUpperCase() === 'OFF')
    .sort((a, b) => new Date(b.startTimeUTC) - new Date(a.startTimeUTC));
  const finishedAway = awayGames
    .filter((g) => String(g.gameState || '').toUpperCase() === 'OFF')
    .sort((a, b) => new Date(b.startTimeUTC) - new Date(a.startTimeUTC));

  if (finishedHome[0]) homeRestDays = restDays(finishedHome[0].startTimeUTC, match.kickoff);
  if (finishedAway[0]) awayRestDays = restDays(finishedAway[0].startTimeUTC, match.kickoff);

  // Prefer richer form from last 5 club games when available
  const formFromClub = (abbr, games) => {
    const recent = games.slice(0, 5);
    if (!recent.length) return null;
    let pts = 0;
    let gf = 0;
    let ga = 0;
    const sequence = [];
    for (const g of recent) {
      const homeIs = String(g.homeTeam?.abbrev || '').toUpperCase() === String(abbr || '').toUpperCase();
      const forG = homeIs ? g.homeTeam?.score : g.awayTeam?.score;
      const ag = homeIs ? g.awayTeam?.score : g.homeTeam?.score;
      if (forG == null || ag == null) continue;
      gf += forG;
      ga += ag;
      if (forG > ag) {
        pts += 2;
        sequence.push('W');
      } else if (forG < ag) {
        // OT/SO loss still 1 pt if game went past regulation — unknown here; treat as L
        pts += 0;
        sequence.push('L');
      } else {
        sequence.push('D');
      }
    }
    return { played: sequence.length, pts, gf, ga, sequence: sequence.join(''), hockey: true };
  };

  const homeForm = formFromClub(homeAb, finishedHome) || formFromL10(homeRow);
  const awayForm = formFromClub(awayAb, finishedAway) || formFromL10(awayRow);

  // H2H from home club schedule vs away abbrev
  if (homeAb && awayAb) {
    h2h = finishedHome
      .filter((g) => {
        const ha = String(g.homeTeam?.abbrev || '').toUpperCase();
        const aa = String(g.awayTeam?.abbrev || '').toUpperCase();
        const opp = String(awayAb).toUpperCase();
        return (ha === String(homeAb).toUpperCase() && aa === opp) || (aa === String(homeAb).toUpperCase() && ha === opp);
      })
      .slice(0, 6)
      .map((g) => ({
        date: g.startTimeUTC || g.gameDate,
        home: nhlTeamName(g.homeTeam),
        away: nhlTeamName(g.awayTeam),
        score:
          g.homeTeam?.score != null && g.awayTeam?.score != null
            ? `${g.homeTeam.score}:${g.awayTeam.score}`
            : '?'
      }));
  }

  return {
    sport: 'hockey',
    homeForm,
    awayForm,
    homeStanding,
    awayStanding,
    h2h,
    tableSize,
    lineups: null,
    lineupsNote:
      'NHL starting goalies / lineups are not in the free public schedule feed — marked unavailable.',
    homeRestDays,
    awayRestDays,
    injuries: null,
    source: 'nhlapi'
  };
}

/**
 * How much supporting context we have (form / table / H2H / lineups / splits / rest).
 * Thin samples get flagged; Safe/Moderate can withhold picks when data is too weak.
 */
function assessDataConfidence(ctx) {
  if (!ctx) {
    return {
      score: 0,
      thin: true,
      parts: [],
      formPlayed: 0,
      h2hCount: 0,
      hasTable: false,
      hasLineups: false,
      hasSplits: false,
      hasRest: false
    };
  }
  const parts = [];
  let score = 0;
  const homePlayed = ctx.homeForm?.played || 0;
  const awayPlayed = ctx.awayForm?.played || 0;
  const formPlayed = Math.min(homePlayed, awayPlayed);
  if (homePlayed >= 3) {
    score += 1;
    parts.push('homeForm');
  } else if (homePlayed > 0) {
    score += 0.4;
    parts.push('homeFormThin');
  }
  if (awayPlayed >= 3) {
    score += 1;
    parts.push('awayForm');
  } else if (awayPlayed > 0) {
    score += 0.4;
    parts.push('awayFormThin');
  }
  const hasTable = Boolean(ctx.homeStanding && ctx.awayStanding);
  if (hasTable) {
    score += 1;
    parts.push('table');
  }
  const h2hCount = Array.isArray(ctx.h2h) ? ctx.h2h.length : 0;
  if (h2hCount >= 2) {
    score += 0.75;
    parts.push('h2h');
  } else if (h2hCount === 1) {
    score += 0.35;
    parts.push('h2hThin');
  }
  const hasLineups = Boolean(ctx.lineups || ctx.hasLineups);
  if (hasLineups) {
    score += 0.5;
    parts.push('lineups');
  }
  const hasSplits = Boolean(
    (ctx.homeStanding?.homePlayed && ctx.awayStanding?.awayPlayed) ||
      (ctx.homeStanding?.homePlayed && ctx.awayStanding?.homePlayed)
  );
  if (hasSplits) {
    score += 0.35;
    parts.push('splits');
  }
  const hasRest = ctx.homeRestDays != null || ctx.awayRestDays != null;
  if (hasRest) {
    score += 0.25;
    parts.push('rest');
  }
  return {
    score: Math.round(score * 100) / 100,
    thin: score < 2,
    parts,
    formPlayed,
    h2hCount,
    hasTable,
    hasLineups,
    hasSplits,
    hasRest
  };
}

/**
 * Prefer markets that are historically easier to hit when the model already agrees
 * (strong favorite ML, clear totals). Weights only affect ranking — displayed p stays raw.
 */
function hitFriendlyWeight(candidate) {
  const market = String(candidate.market || '');
  const sel = String(candidate.selection || '');
  if (market === 'Match Winner' && sel !== 'Draw' && candidate.probability >= 0.62) return 1.1;
  if (market === 'Totals' && /Over 1\.5/i.test(sel) && candidate.probability >= 0.68) return 1.08;
  if (market === 'Totals' && /Under 1\.5/i.test(sel) && candidate.probability >= 0.6) return 1.05;
  if (market === 'Totals' && /Over 5\.5/i.test(sel) && candidate.probability >= 0.58) return 1.06;
  if (market === 'Totals' && /Under 5\.5/i.test(sel) && candidate.probability >= 0.55) return 1.04;
  if (market === 'BTTS' && /No BTTS/i.test(sel) && candidate.probability >= 0.58) return 1.03;
  if (market === 'First Half') return 0.9;
  if (market === 'Match Winner' && sel === 'Draw') return 0.94;
  if (market === 'Maps' && /-1\.5/i.test(sel)) return 0.88;
  if (market === 'Puck Line') return 0.9;
  return 1;
}

function materializeSuggestion(c, match, bookOdds, data, meta = {}) {
  const modelOdds = fairOdds(c.probability);
  const book = findBookOdds(bookOdds, c);
  const locale = meta.locale || 'en';
  const reasoning =
    locale === 'tr' ? c.reasoningTr || c.reasoning : c.reasoningEn || c.reasoning;
  return {
    matchId: match.id,
    matchLabel: `${match.home} vs ${match.away}`,
    market: c.market,
    selection: c.selection,
    probability: Math.round(c.probability * 1000) / 10,
    probabilityRaw: c.probability,
    modelFairOdds: modelOdds,
    bookOdds: book,
    oddsDisplay: book != null ? book : null,
    oddsNote:
      book != null
        ? 'Bookmaker odds from The Odds API'
        : 'Bookmaker odds not available without a key — showing model fair odds only',
    reasoning,
    reasoningTr: c.reasoningTr || c.reasoning,
    reasoningEn: c.reasoningEn || c.reasoning,
    whyBullets: c.whyBullets || [],
    sampleThin: data.thin,
    dataConfidence: data.score,
    dataParts: data.parts,
    kickoff: match.kickoff,
    home: match.home,
    away: match.away,
    leagueId: match.leagueId || null,
    leagueName: match.leagueName || null,
    sport: match.sport || meta.sport || null,
    provider: match.provider || null,
    started: match.started,
    finished: match.finished,
    notStarted: match.notStarted,
    cartOdds: book != null ? book : modelOdds,
    ...meta
  };
}

function filterBandCandidates(candidates, bandCfg, data, riskLevelForFill = 1) {
  const ranked = [...candidates]
    .map((c) => ({ ...c, rankScore: c.probability * hitFriendlyWeight(c) }))
    .sort((a, b) => b.rankScore - a.rankScore || b.probability - a.probability);

  let band = ranked.filter((c) => c.probability >= bandCfg.min && c.probability < bandCfg.max);

  // Safe / Moderate / Suggested hit-rate bands: withhold when data is too thin unless p is extreme.
  if (bandCfg.minDataScore > 0) {
    band = band.filter((c) => {
      if (data.score >= bandCfg.minDataScore) return true;
      return c.probability >= 0.72;
    });
  }

  const maxItems = bandCfg.maxItems || 3;
  band = band.slice(0, maxItems);

  // Only research / fill bands pad with nearby candidates.
  if (bandCfg.fill && band.length < 3) {
    const start = clamp((Number(riskLevelForFill) - 1) * 2, 0, Math.max(0, ranked.length - 3));
    const padded = ranked.slice(start, start + maxItems);
    const seen = new Set(band.map((c) => `${c.market}|${c.selection}`));
    for (const c of padded) {
      const key = `${c.market}|${c.selection}`;
      if (seen.has(key)) continue;
      band.push(c);
      seen.add(key);
      if (band.length >= maxItems) break;
    }
  }

  return band;
}

function pickByRisk(candidates, riskLevel, bookOdds, match, ctx, locale = 'en') {
  const bandCfg = RISK_THRESHOLDS[Number(riskLevel)] || RISK_THRESHOLDS[1];
  const data = assessDataConfidence(ctx);
  const band = filterBandCandidates(candidates, bandCfg, data, riskLevel);
  return band.map((c) =>
    materializeSuggestion(c, match, bookOdds, data, {
      riskLevel: Number(riskLevel),
      locale
    })
  );
}

/**
 * Bucket one match's market candidates into Suggested Safe / Medium / Medium-Hard / Hard.
 * Safe prefers a single highest-prob leg per match.
 */
function bucketSuggestedBands(candidates, match, bookOdds, ctx, sport, locale = 'en') {
  const data = assessDataConfidence(ctx);
  const byBand = {};
  for (const id of SUGGESTED_BAND_ORDER) {
    const cfg = SUGGESTED_BANDS[id];
    let picked = filterBandCandidates(candidates, cfg, data, cfg.riskLevel);
    if (cfg.perMatch && picked.length > cfg.perMatch) {
      picked = picked.slice(0, cfg.perMatch);
    }
    byBand[id] = picked.map((c) =>
      materializeSuggestion(c, match, bookOdds, data, {
        sport,
        riskLevel: cfg.historyRiskLevel,
        suggestedBand: id,
        researchOnly: Boolean(cfg.research),
        locale
      })
    );
  }
  return { byBand, data };
}

function findBookOdds(bookOdds, candidate) {
  if (!bookOdds || !bookOdds.length) return null;
  const sel = candidate.selection.toLowerCase();
  const market = candidate.market.toLowerCase();
  for (const o of bookOdds) {
    if (o.market && market.includes(o.market.toLowerCase()) && o.selection && sel.includes(o.selection.toLowerCase())) {
      return o.price;
    }
    if (o.name && sel.includes(String(o.name).toLowerCase())) return o.price;
  }
  return null;
}

async function fetchBookOdds(match, keys) {
  if (!keys.oddsApi) {
    return { odds: [], note: 'Bookmaker odds not available without a key — model fair odds shown.' };
  }
  try {
    const sportKeys = [
      'soccer_germany_bundesliga',
      'soccer_germany_bundesliga2',
      'soccer_epl',
      'basketball_nba',
      'icehockey_nhl'
    ];
    for (const sk of sportKeys) {
      const res = await oddsApiGet(
        `/v4/sports/${sk}/odds?regions=eu&markets=h2h,totals&oddsFormat=decimal`,
        keys.oddsApi
      );
      if (!res.ok || !Array.isArray(res.data)) continue;
      const hit = res.data.find((g) => {
        const home = (g.home_team || '').toLowerCase();
        const away = (g.away_team || '').toLowerCase();
        return (
          home.includes(match.home.toLowerCase().slice(0, 5)) ||
          match.home.toLowerCase().includes(home.slice(0, 5)) ||
          away.includes(match.away.toLowerCase().slice(0, 5))
        );
      });
      if (!hit) continue;
      const flat = [];
      for (const bk of hit.bookmakers || []) {
        for (const m of bk.markets || []) {
          for (const o of m.outcomes || []) {
            flat.push({
              bookmaker: bk.title,
              market: m.key,
              selection: o.name,
              name: o.name,
              price: o.price,
              point: o.point
            });
          }
        }
      }
      return { odds: flat, note: `Odds from The Odds API (${sk}).`, remaining: res.remaining };
    }
    return { odds: [], note: 'No matching Odds API event for this fixture right now.' };
  } catch (e) {
    return { odds: [], note: `Odds fetch failed: ${e.message}` };
  }
}

async function loadAnalysisContext(match, league, keys, loc) {
  if (league.provider === 'openligadb') {
    return { ok: true, ctx: await loadOpenLigaContext(match, league) };
  }
  if (league.provider === 'nhlapi') {
    return { ok: true, ctx: await loadNhlContext(match) };
  }
  if (league.provider === 'pandascore') {
    if (!keys.pandascore) {
      return { ok: false, locked: true, error: t(loc, 'lockNeedsPandascoreShort') };
    }
    return {
      ok: true,
      ctx: {
        sport: 'esports',
        homeForm: { played: 0, pts: 0, gf: 0, ga: 0, sequence: '' },
        awayForm: { played: 0, pts: 0, gf: 0, ga: 0, sequence: '' },
        homeStanding: null,
        awayStanding: null,
        h2h: [],
        lineups: null,
        lineupsNote:
          loc === 'tr'
            ? 'CS kadro/form PandaScore ücretsiz planda sınırlı.'
            : 'CS roster/form limited on PandaScore free fixtures.',
        homeRestDays: null,
        awayRestDays: null,
        injuries: null,
        source: 'pandascore',
        notes: []
      }
    };
  }
  if (keys.highlightly) {
    return { ok: true, ctx: await loadHighlightlyContext(match, league, keys.highlightly) };
  }
  return { ok: false, locked: true, error: t(loc, 'lockNeedsHighlightlyShort') };
}

function localizeSuggestionReasoning(suggestions, locale) {
  return suggestions.map((s) => ({
    ...s,
    reasoning: locale === 'tr' ? s.reasoningTr || s.reasoning : s.reasoningEn || s.reasoning
  }));
}

async function analyzeMatch(payload, keys, _store, locale = 'tr') {
  const { match, riskLevel = 1 } = payload;
  const found = findLeague(match.leagueId);
  if (!found) return { ok: false, error: 'Unknown league' };
  const { league } = found;
  const loc = locale === 'en' ? 'en' : 'tr';
  const levels = riskLevelsForLocale(loc);
  const risk = levels.find((r) => r.id === Number(riskLevel)) || levels[0];

  const loaded = await loadAnalysisContext(match, league, keys, loc);
  if (!loaded.ok) return loaded;
  const ctx = enrichContext(loaded.ctx, match);

  const book = await fetchBookOdds(match, keys);
  const sport = league.sport || match.sport || 'football';
  const dataConfidence = assessDataConfidence(ctx);
  const candidates = candidatesForSport(sport, match, ctx, { locale: loc, data: dataConfidence });
  let suggestions = pickByRisk(candidates, risk.id, book.odds, match, ctx, loc);
  suggestions = localizeSuggestionReasoning(suggestions, loc).map((s) => ({
    ...s,
    kickoff: match.kickoff,
    home: match.home,
    away: match.away,
    sport,
    cartOdds: s.oddsDisplay != null ? s.oddsDisplay : s.modelFairOdds
  }));

  const strength = buildMatchStrength({ ...ctx, sport }, match);

  return {
    ok: true,
    match,
    risk,
    context: {
      homeForm: ctx.homeForm,
      awayForm: ctx.awayForm,
      homeStanding: ctx.homeStanding,
      awayStanding: ctx.awayStanding,
      h2h: ctx.h2h,
      meetingsSummary: ctx.meetingsSummary || null,
      lineupsNote: ctx.lineupsNote,
      hasLineups: Boolean(ctx.lineups || ctx.hasLineups),
      homeRestDays: ctx.homeRestDays,
      awayRestDays: ctx.awayRestDays,
      homeMomentum: ctx.homeMomentum,
      awayMomentum: ctx.awayMomentum,
      strength,
      source: ctx.source,
      notes: ctx.notes || [],
      dataConfidence: dataConfidence.score,
      sampleThin: dataConfidence.thin,
      dataParts: dataConfidence.parts
    },
    suggestions,
    thresholds: RISK_THRESHOLDS[risk.id] || RISK_THRESHOLDS[1],
    cartProbPresets: CART_PROB_PRESETS,
    oddsNote: book.note,
    disclaimer: t(loc, 'disclaimer'),
    winRateNote: t(loc, 'winRateNote'),
    sampleThinNote: dataConfidence.thin ? t(loc, 'sampleThinNote') : null,
    injuriesNote: ctx.injuriesNote || t(loc, 'injuriesNote'),
    ultraNote:
      loc === 'tr'
        ? 'Ultra motor v2: Elo güç, form ivmesi, tablo, son karşılaşmalar/H2H, iç saha-deplasman, Poisson gol oranları, dinlenme, kadro (varsa). Sakatlık ücretsiz kaynakta yok — uydurulmaz.'
        : 'Ultra engine v2: Elo strength, form momentum, table, last meetings/H2H, home-away splits, Poisson rates, rest, lineups when free. Injuries unavailable on free sources — never invented.',
    riskLevels: levels
  };
}

/**
 * Analyze one unfinished match into all Suggested bands (single context/odds fetch).
 */
async function analyzeMatchSuggested(match, keys, locale = 'tr') {
  const found = findLeague(match.leagueId);
  if (!found) return { ok: false, error: 'Unknown league' };
  const { league } = found;
  const loc = locale === 'en' ? 'en' : 'tr';
  const loaded = await loadAnalysisContext(match, league, keys, loc);
  if (!loaded.ok) return loaded;
  const ctx = enrichContext(loaded.ctx, match);
  const book = await fetchBookOdds(match, keys);
  const sport = league.sport || match.sport || 'football';
  const enrichedMatch = {
    ...match,
    leagueId: match.leagueId || league.id,
    leagueName: match.leagueName || league.name,
    sport,
    provider: match.provider || league.provider
  };
  const dataPre = assessDataConfidence(ctx);
  const candidates = candidatesForSport(sport, enrichedMatch, ctx, { locale: loc, data: dataPre });
  const { byBand, data } = bucketSuggestedBands(candidates, enrichedMatch, book.odds, ctx, sport, loc);
  return {
    ok: true,
    match: enrichedMatch,
    byBand,
    oddsNote: book.note,
    dataConfidence: data.score,
    sampleThin: data.thin
  };
}

module.exports = {
  analyzeMatch,
  analyzeMatchSuggested,
  RISK_LEVELS,
  RISK_THRESHOLDS,
  SUGGESTED_BANDS,
  SUGGESTED_BAND_ORDER,
  CART_PROB_PRESETS,
  riskLevelsForLocale,
  assessDataConfidence,
  bucketSuggestedBands,
  loadNhlContext
};
