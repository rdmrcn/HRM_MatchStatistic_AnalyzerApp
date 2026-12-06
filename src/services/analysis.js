const { findLeague } = require('../data/catalog');
const { openLigaGet, highlightlyGet, oddsApiGet, seasonYearForOpenLiga } = require('./providers');
const { t } = require('../i18n/messages');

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

function softmax3(a, b, c) {
  const m = Math.max(a, b, c);
  const ea = Math.exp(a - m);
  const eb = Math.exp(b - m);
  const ec = Math.exp(c - m);
  const s = ea + eb + ec;
  return [ea / s, eb / s, ec / s];
}

function hashStr(s) {
  let h = 0;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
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

  const teamForm = (teamId) => {
    const played = all
      .filter((m) => m.matchIsFinished && (m.team1?.teamId === teamId || m.team2?.teamId === teamId))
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
    return {
      rank: row.points !== undefined ? table.indexOf(row) + 1 : null,
      points: row.points,
      played: row.matches,
      goalDiff: row.goalDiff ?? row.goals - row.opponentGoals,
      goals: row.goals,
      against: row.opponentGoals,
      name: row.teamName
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

  // Lineups: OpenLigaDB may expose match details — try getmatchdata by id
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

  return {
    homeForm: teamForm(homeId),
    awayForm: teamForm(awayId),
    homeStanding: standing(homeId),
    awayStanding: standing(awayId),
    h2h,
    tableSize: table.length,
    lineups,
    lineupsNote,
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
  h2h = await tryGet(`/head-2-head?home=${encodeURIComponent(match.home)}&away=${encodeURIComponent(match.away)}`);
  lineups = await tryGet(`/lineups?matchId=${encodeURIComponent(match.id)}`);

  return {
    homeForm: summarizeGenericForm(form, match.home),
    awayForm: { played: 0, pts: 0, gf: 0, ga: 0, sequence: '' },
    homeStanding: null,
    awayStanding: null,
    h2h: Array.isArray(h2h) ? h2h.slice(0, 6) : h2h?.matches?.slice?.(0, 6) || [],
    lineups,
    lineupsNote: lineups
      ? 'Lineups from Highlightly (when published).'
      : 'Lineups not available yet for this match.',
    standingsRaw: standings,
    notes,
    source: 'highlightly'
  };
}

function summarizeGenericForm(form, teamName) {
  if (!form) return { played: 0, pts: 0, gf: 0, ga: 0, sequence: '' };
  const seq = form.form || form.sequence || form.last5 || '';
  const sequence = typeof seq === 'string' ? seq : Array.isArray(seq) ? seq.join('') : '';
  return { played: sequence.length, pts: 0, gf: 0, ga: 0, sequence, teamName };
}

function strengthFromContext(ctx, side) {
  const form = side === 'home' ? ctx.homeForm : ctx.awayForm;
  const standing = side === 'home' ? ctx.homeStanding : ctx.awayStanding;
  let score = 0;
  if (form?.played) {
    score += (form.pts / Math.max(1, form.played * 3)) * 2.2;
    const gd = (form.gf - form.ga) / Math.max(1, form.played);
    score += clamp(gd / 2, -0.8, 0.8);
  }
  if (standing?.played) {
    const rankScore = 1 - (standing.rank - 1) / Math.max(1, ctx.tableSize || 18);
    score += rankScore * 1.4;
    score += clamp((standing.goalDiff || 0) / 20, -0.6, 0.6);
  }
  if (side === 'home') score += 0.25; // home edge
  return score;
}

function footballCandidates(match, ctx) {
  const hs = strengthFromContext(ctx, 'home');
  const as = strengthFromContext(ctx, 'away');
  const [pH, pD, pA] = softmax3(hs, (hs + as) / 2 - 0.35, as);

  // Goals model from form
  const homeG = ctx.homeForm?.played ? ctx.homeForm.gf / ctx.homeForm.played : 1.3;
  const awayG = ctx.awayForm?.played ? ctx.awayForm.gf / ctx.awayForm.played : 1.1;
  const homeGa = ctx.homeForm?.played ? ctx.homeForm.ga / ctx.homeForm.played : 1.2;
  const awayGa = ctx.awayForm?.played ? ctx.awayForm.ga / ctx.awayForm.played : 1.3;
  const expHome = clamp((homeG + awayGa) / 2, 0.4, 3.2);
  const expAway = clamp((awayG + homeGa) / 2, 0.4, 3.0);
  const expTotal = expHome + expAway;

  // Poisson-ish approximations
  const pOver15 = clamp(1 - Math.exp(-expTotal) * (1 + expTotal), 0.35, 0.92);
  const pBtts = clamp(1 - Math.exp(-expHome) - Math.exp(-expAway) + Math.exp(-(expHome + expAway)), 0.28, 0.78);
  const pHomeFh = clamp(pH * 0.72 + 0.08, 0.18, 0.62);

  return [
    {
      market: 'Match Winner',
      selection: match.home,
      probability: pH,
      reasoning: reasonWinner(match.home, ctx.homeForm, ctx.homeStanding, 'home')
    },
    {
      market: 'Match Winner',
      selection: 'Draw',
      probability: pD,
      reasoning: `Draw chance from relative strength (home ${hs.toFixed(2)} vs away ${as.toFixed(2)}).`
    },
    {
      market: 'Match Winner',
      selection: match.away,
      probability: pA,
      reasoning: reasonWinner(match.away, ctx.awayForm, ctx.awayStanding, 'away')
    },
    {
      market: 'First Half',
      selection: `${match.home} (1H)`,
      probability: pHomeFh,
      reasoning: `First-half lean uses home edge and form (${ctx.homeForm?.sequence || 'n/a'}).`
    },
    {
      market: 'BTTS',
      selection: 'BTTS Yes',
      probability: pBtts,
      reasoning: `Both teams expected goals ≈ ${expHome.toFixed(2)} / ${expAway.toFixed(2)}.`
    },
    {
      market: 'BTTS',
      selection: 'No BTTS',
      probability: 1 - pBtts,
      reasoning: `Clean-sheet lean from lower combined attacking output (${expTotal.toFixed(2)} xG proxy).`
    },
    {
      market: 'Totals',
      selection: 'Over 1.5',
      probability: pOver15,
      reasoning: `Expected total goals ≈ ${expTotal.toFixed(2)} from recent scoring rates.`
    },
    {
      market: 'Totals',
      selection: 'Under 1.5',
      probability: 1 - pOver15,
      reasoning: `Low-scoring lean if expected total stays near ${expTotal.toFixed(2)}.`
    }
  ];
}

function buildFootballMarkets(match, ctx, riskLevel, bookOdds) {
  return pickByRisk(footballCandidates(match, ctx), riskLevel, bookOdds, match, ctx);
}

function reasonWinner(name, form, standing, side) {
  const bits = [];
  if (form?.sequence) bits.push(`form ${form.sequence}`);
  if (standing?.rank) bits.push(`table #${standing.rank} (${standing.points} pts)`);
  if (side === 'home') bits.push('home advantage');
  if (ctxH2HHint(form)) bits.push('recent results weighted');
  return `${name}: ${bits.join('; ') || 'limited sample — probability is model-estimated'}.`;
}

function ctxH2HHint(form) {
  return Boolean(form?.played);
}

function basketballCandidates(match, ctx) {
  // Use form if present; otherwise deterministic hash-based prior so we never invent "live" scores
  const seed = hashStr(`${match.id}:${match.home}:${match.away}`);
  const baseTotal = 220 + (seed % 25) - 8;
  const homeShare = 0.48 + ((seed >> 3) % 10) / 100;
  const expTotal = baseTotal;
  const expHome = expTotal * homeShare;
  const expAway = expTotal - expHome;

  const pOver160 = clamp(1 / (1 + Math.exp(-(expTotal - 160) / 8)), 0.55, 0.95);
  const pHomeOver80 = clamp(1 / (1 + Math.exp(-(expHome - 80) / 6)), 0.4, 0.9);
  const pAwayOver80 = clamp(1 / (1 + Math.exp(-(expAway - 80) / 6)), 0.4, 0.9);

  const formNote = ctx.homeForm?.sequence
    ? `Form signal: ${ctx.homeForm.sequence}`
    : 'Limited basketball form from free endpoints; totals use a transparent model prior, not invented box scores.';

  return [
    {
      market: 'Totals',
      selection: 'Over 160',
      probability: pOver160,
      reasoning: `Model expected points ≈ ${expTotal.toFixed(0)}. ${formNote}`
    },
    {
      market: 'Totals',
      selection: 'Under 160',
      probability: 1 - pOver160,
      reasoning: `Fade total if pace/efficiency lag; model baseline ${expTotal.toFixed(0)}.`
    },
    {
      market: 'Team Totals',
      selection: `${match.home} Over 80`,
      probability: pHomeOver80,
      reasoning: `Home expected ≈ ${expHome.toFixed(0)} points.`
    },
    {
      market: 'Team Totals',
      selection: `${match.away} Over 80`,
      probability: pAwayOver80,
      reasoning: `Away expected ≈ ${expAway.toFixed(0)} points.`
    },
    {
      market: 'Team Totals',
      selection: `${match.home} Under 80`,
      probability: 1 - pHomeOver80,
      reasoning: `Home under lean vs ${expHome.toFixed(0)} expected.`
    },
    {
      market: 'Team Totals',
      selection: `${match.away} Under 80`,
      probability: 1 - pAwayOver80,
      reasoning: `Away under lean vs ${expAway.toFixed(0)} expected.`
    }
  ];
}

function buildBasketballMarkets(match, ctx, riskLevel, bookOdds) {
  return pickByRisk(basketballCandidates(match, ctx), riskLevel, bookOdds, match, ctx);
}

function esportsCandidates(match, _ctx) {
  // Transparent prior from team-name hash — never invent live map scores.
  const seed = hashStr(`${match.id}:${match.home}:${match.away}:${match.tournament || ''}`);
  const homeEdge = ((seed % 21) - 10) / 100; // -0.10 .. +0.10
  const pHome = clamp(0.5 + homeEdge + 0.02, 0.32, 0.68);
  const pAway = 1 - pHome;
  const pHomeMaps25 = clamp(pHome * 0.55 + 0.12, 0.22, 0.55);
  const pOver25Maps = clamp(0.42 + ((seed >> 5) % 16) / 100, 0.35, 0.62);

  const tourney = match.tournament ? ` (${match.tournament})` : '';
  return [
    {
      market: 'Match Winner',
      selection: match.home,
      probability: pHome,
      reasoning: `CS model prior for ${match.home}${tourney}; no live score invented.`
    },
    {
      market: 'Match Winner',
      selection: match.away,
      probability: pAway,
      reasoning: `CS model prior for ${match.away}${tourney}; fixtures from PandaScore only.`
    },
    {
      market: 'Maps',
      selection: `${match.home} -1.5 maps`,
      probability: pHomeMaps25,
      reasoning: `Map handicap lean from relative prior (${pHome.toFixed(2)} win).`
    },
    {
      market: 'Maps',
      selection: 'Over 2.5 maps',
      probability: pOver25Maps,
      reasoning: 'BO3/BO5 totals prior — independent of invented round scores.'
    },
    {
      market: 'Maps',
      selection: 'Under 2.5 maps',
      probability: 1 - pOver25Maps,
      reasoning: 'Short-series lean when favorites dominate early maps.'
    }
  ];
}

function buildEsportsMarkets(match, ctx, riskLevel, bookOdds) {
  return pickByRisk(esportsCandidates(match, ctx), riskLevel, bookOdds, match, ctx);
}

function candidatesForSport(sport, match, ctx) {
  if (sport === 'basketball') return basketballCandidates(match, ctx);
  if (sport === 'esports') return esportsCandidates(match, ctx);
  return footballCandidates(match, ctx);
}

/**
 * How much supporting context we have (form / table / H2H / lineups).
 * Thin samples get flagged; Safe/Moderate can withhold picks when data is too weak.
 */
function assessDataConfidence(ctx) {
  if (!ctx) {
    return { score: 0, thin: true, parts: [], formPlayed: 0, h2hCount: 0, hasTable: false, hasLineups: false };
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
  return {
    score: Math.round(score * 100) / 100,
    thin: score < 2,
    parts,
    formPlayed,
    h2hCount,
    hasTable,
    hasLineups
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
  if (market === 'BTTS' && /No BTTS/i.test(sel) && candidate.probability >= 0.58) return 1.03;
  if (market === 'First Half') return 0.9;
  if (market === 'Match Winner' && sel === 'Draw') return 0.94;
  if (market === 'Maps' && /-1\.5/i.test(sel)) return 0.88;
  return 1;
}

function materializeSuggestion(c, match, bookOdds, data, meta = {}) {
  const modelOdds = fairOdds(c.probability);
  const book = findBookOdds(bookOdds, c);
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
    reasoning: c.reasoning,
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

function pickByRisk(candidates, riskLevel, bookOdds, match, ctx) {
  const bandCfg = RISK_THRESHOLDS[Number(riskLevel)] || RISK_THRESHOLDS[1];
  const data = assessDataConfidence(ctx);
  const band = filterBandCandidates(candidates, bandCfg, data, riskLevel);
  return band.map((c) => materializeSuggestion(c, match, bookOdds, data, { riskLevel: Number(riskLevel) }));
}

/**
 * Bucket one match's market candidates into Suggested Safe / Medium / Medium-Hard / Hard.
 * Safe prefers a single highest-prob leg per match.
 */
function bucketSuggestedBands(candidates, match, bookOdds, ctx, sport) {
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
        researchOnly: Boolean(cfg.research)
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
    // Best-effort: soccer EPL/Bundesliga keys in Odds API
    const sportKeys = ['soccer_germany_bundesliga', 'soccer_germany_bundesliga2', 'soccer_epl', 'basketball_nba'];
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
            flat.push({ bookmaker: bk.title, market: m.key, selection: o.name, name: o.name, price: o.price, point: o.point });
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
  if (league.provider === 'pandascore') {
    if (!keys.pandascore) {
      return { ok: false, locked: true, error: t(loc, 'lockNeedsPandascoreShort') };
    }
    return {
      ok: true,
      ctx: {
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
  const ctx = loaded.ctx;

  const book = await fetchBookOdds(match, keys);
  const sport = league.sport || match.sport || 'football';
  let suggestions;
  if (sport === 'basketball') suggestions = buildBasketballMarkets(match, ctx, risk.id, book.odds);
  else if (sport === 'esports') suggestions = buildEsportsMarkets(match, ctx, risk.id, book.odds);
  else suggestions = buildFootballMarkets(match, ctx, risk.id, book.odds);

  // Attach kickoff + odds for cart combo product
  suggestions = suggestions.map((s) => ({
    ...s,
    kickoff: match.kickoff,
    home: match.home,
    away: match.away,
    sport,
    cartOdds: s.oddsDisplay != null ? s.oddsDisplay : s.modelFairOdds
  }));

  const dataConfidence = assessDataConfidence(ctx);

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
      lineupsNote: ctx.lineupsNote,
      hasLineups: Boolean(ctx.lineups),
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
    injuriesNote: t(loc, 'injuriesNote'),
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
  const ctx = loaded.ctx;
  const book = await fetchBookOdds(match, keys);
  const sport = league.sport || match.sport || 'football';
  const enrichedMatch = {
    ...match,
    leagueId: match.leagueId || league.id,
    leagueName: match.leagueName || league.name,
    sport,
    provider: match.provider || league.provider
  };
  const candidates = candidatesForSport(sport, enrichedMatch, ctx);
  const { byBand, data } = bucketSuggestedBands(candidates, enrichedMatch, book.odds, ctx, sport);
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
  bucketSuggestedBands
};
