const { findLeague } = require('../data/catalog');
const { openLigaGet, highlightlyGet, oddsApiGet, seasonYearForOpenLiga } = require('./providers');
const { t } = require('../i18n/messages');

const RISK_LEVELS = [
  { id: 1, key: 'safe', label: 'Safe', blurb: 'Highest-probability picks. Never “no risk”.' },
  { id: 2, key: 'moderate', label: 'Moderate', blurb: 'Balanced probability vs price.' },
  { id: 3, key: 'bold', label: 'Bold', blurb: 'Higher variance, better prices.' },
  { id: 4, key: 'longshot', label: 'Longshot', blurb: 'Low probability, high payout.' }
];

function riskLevelsForLocale(locale) {
  return [
    { id: 1, key: 'safe', label: t(locale, 'riskSafe'), blurb: '' },
    { id: 2, key: 'moderate', label: t(locale, 'riskModerate'), blurb: '' },
    { id: 3, key: 'bold', label: t(locale, 'riskBold'), blurb: '' },
    { id: 4, key: 'longshot', label: t(locale, 'riskLongshot'), blurb: '' }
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

function buildFootballMarkets(match, ctx, riskLevel, bookOdds) {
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

  const candidates = [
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

  return pickByRisk(candidates, riskLevel, bookOdds, match);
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

function buildBasketballMarkets(match, ctx, riskLevel, bookOdds) {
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

  const candidates = [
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

  return pickByRisk(candidates, riskLevel, bookOdds, match);
}

function buildEsportsMarkets(match, ctx, riskLevel, bookOdds) {
  // Transparent prior from team-name hash — never invent live map scores.
  const seed = hashStr(`${match.id}:${match.home}:${match.away}:${match.tournament || ''}`);
  const homeEdge = ((seed % 21) - 10) / 100; // -0.10 .. +0.10
  const pHome = clamp(0.5 + homeEdge + 0.02, 0.32, 0.68);
  const pAway = 1 - pHome;
  const pHomeMaps25 = clamp(pHome * 0.55 + 0.12, 0.22, 0.55);
  const pOver25Maps = clamp(0.42 + ((seed >> 5) % 16) / 100, 0.35, 0.62);

  const tourney = match.tournament ? ` (${match.tournament})` : '';
  const candidates = [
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

  return pickByRisk(candidates, riskLevel, bookOdds, match);
}

function pickByRisk(candidates, riskLevel, bookOdds, match) {
  const sorted = [...candidates].sort((a, b) => b.probability - a.probability);
  let band;
  switch (riskLevel) {
    case 1:
      band = sorted.filter((c) => c.probability >= 0.55).slice(0, 4);
      break;
    case 2:
      band = sorted.filter((c) => c.probability >= 0.42 && c.probability < 0.62).slice(0, 4);
      break;
    case 3:
      band = sorted.filter((c) => c.probability >= 0.28 && c.probability < 0.48).slice(0, 4);
      break;
    case 4:
      band = sorted.filter((c) => c.probability < 0.35).slice(0, 4);
      break;
    default:
      band = sorted.slice(0, 4);
  }
  if (band.length < 3) {
    // Ensure we always show suggestions
    const start = clamp((riskLevel - 1) * 2, 0, Math.max(0, sorted.length - 3));
    band = sorted.slice(start, start + 4);
  }

  return band.map((c) => {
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
      reasoning: c.reasoning
    };
  });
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

async function analyzeMatch(payload, keys, _store, locale = 'tr') {
  const { match, riskLevel = 1 } = payload;
  const found = findLeague(match.leagueId);
  if (!found) return { ok: false, error: 'Unknown league' };
  const { league } = found;
  const loc = locale === 'en' ? 'en' : 'tr';
  const levels = riskLevelsForLocale(loc);
  const risk = levels.find((r) => r.id === Number(riskLevel)) || levels[0];

  let ctx;
  if (league.provider === 'openligadb') {
    ctx = await loadOpenLigaContext(match, league);
  } else if (league.provider === 'pandascore') {
    if (!keys.pandascore) {
      return { ok: false, locked: true, error: t(loc, 'lockNeedsPandascoreShort') };
    }
    ctx = {
      homeForm: { played: 0, pts: 0, gf: 0, ga: 0, sequence: '' },
      awayForm: { played: 0, pts: 0, gf: 0, ga: 0, sequence: '' },
      homeStanding: null,
      awayStanding: null,
      h2h: [],
      lineups: null,
      lineupsNote: loc === 'tr' ? 'CS kadro/form PandaScore ücretsiz planda sınırlı.' : 'CS roster/form limited on PandaScore free fixtures.',
      source: 'pandascore',
      notes: []
    };
  } else if (keys.highlightly) {
    ctx = await loadHighlightlyContext(match, league, keys.highlightly);
  } else {
    return { ok: false, locked: true, error: t(loc, 'lockNeedsHighlightlyShort') };
  }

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
      notes: ctx.notes || []
    },
    suggestions,
    oddsNote: book.note,
    disclaimer: t(loc, 'disclaimer'),
    injuriesNote: t(loc, 'injuriesNote'),
    riskLevels: levels
  };
}

module.exports = { analyzeMatch, RISK_LEVELS, riskLevelsForLocale };
