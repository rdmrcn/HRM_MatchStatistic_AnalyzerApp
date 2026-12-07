/**
 * Elo-like strength + factor helpers. Missing fields degrade gracefully.
 */

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

const BASE_ELO = 1500;

/**
 * Approximate Elo from league standing (rank + points share + goal diff).
 */
function eloFromStanding(standing, tableSize = 18) {
  if (!standing || !standing.played) return null;
  const size = Math.max(2, tableSize || 18);
  const rank = standing.rank || size;
  const rankFactor = 1 - (rank - 1) / Math.max(1, size - 1);
  let elo = BASE_ELO + (rankFactor - 0.5) * 400;
  if (standing.points != null && standing.played) {
    const maxPts = standing.played * (standing.hockey ? 2 : 3);
    const pct = standing.points / Math.max(1, maxPts);
    elo += (pct - 0.5) * 220;
  }
  if (standing.goalDiff != null) {
    elo += clamp(standing.goalDiff / Math.max(1, standing.played), -2.5, 2.5) * 35;
  }
  return Math.round(elo);
}

/**
 * Elo nudge from recent form (W/D/L or W/OTL/L sequences).
 */
function eloFromForm(form) {
  if (!form?.played) return 0;
  const maxPts = form.hockey ? form.played * 2 : form.played * 3;
  const pct = (form.pts || 0) / Math.max(1, maxPts);
  const gd = ((form.gf || 0) - (form.ga || 0)) / Math.max(1, form.played);
  return Math.round((pct - 0.5) * 180 + clamp(gd, -2, 2) * 25);
}

function combinedElo(standing, form, tableSize, homeBoost = 0) {
  const base = eloFromStanding(standing, tableSize) ?? BASE_ELO;
  return base + eloFromForm(form) + homeBoost;
}

/** Classic Elo win probability (2-way). */
function eloWinProb(eloA, eloB) {
  return 1 / (1 + Math.pow(10, -(eloA - eloB) / 400));
}

/**
 * 3-way (home/draw/away) from relative Elo — football.
 * Draw mass shrinks when the Elo gap grows.
 */
function threeWayFromElo(eloHome, eloAway) {
  const gap = eloHome - eloAway;
  const pHome2 = eloWinProb(eloHome, eloAway);
  const drawBase = 0.28 - clamp(Math.abs(gap) / 900, 0, 0.16);
  const pD = clamp(drawBase, 0.14, 0.3);
  const rem = 1 - pD;
  const pH = clamp(pHome2 * rem, 0.12, 0.78);
  const pA = clamp(1 - pH - pD, 0.1, 0.75);
  const s = pH + pD + pA;
  return [pH / s, pD / s, pA / s];
}

/**
 * Home/away split score (−1..+1-ish) when split stats exist.
 */
function splitEdge(standing, side) {
  if (!standing) return 0;
  if (side === 'home' && standing.homePlayed) {
    const max = standing.hockey ? standing.homePlayed * 2 : standing.homePlayed * 3;
    return clamp((standing.homePoints || 0) / Math.max(1, max) - 0.45, -0.35, 0.4);
  }
  if (side === 'away' && standing.awayPlayed) {
    const max = standing.hockey ? standing.awayPlayed * 2 : standing.awayPlayed * 3;
    return clamp((standing.awayPoints || 0) / Math.max(1, max) - 0.4, -0.35, 0.35);
  }
  return 0;
}

/**
 * H2H edge for home side from recent meetings (−0.2..0.2).
 */
function h2hEdge(h2h, homeName, awayName) {
  if (!Array.isArray(h2h) || !h2h.length) return 0;
  let homePts = 0;
  let n = 0;
  for (const g of h2h.slice(0, 6)) {
    const score = String(g.score || '');
    const m = score.match(/(\d+)\s*[:\-]\s*(\d+)/);
    if (!m) continue;
    const hs = Number(m[1]);
    const as = Number(m[2]);
    const gHome = String(g.home || '').toLowerCase();
    const wantHome = String(homeName || '').toLowerCase();
    const homeIsListed = gHome.includes(wantHome.slice(0, 5)) || wantHome.includes(gHome.slice(0, 5));
    const homeFor = homeIsListed ? hs : as;
    const awayFor = homeIsListed ? as : hs;
    n += 1;
    if (homeFor > awayFor) homePts += 1;
    else if (homeFor === awayFor) homePts += 0.5;
  }
  if (!n) return 0;
  return clamp(homePts / n - 0.5, -0.25, 0.25) * 0.8;
}

/**
 * Rest / schedule density: days since last game (null if unknown).
 */
function restDays(lastKickoffIso, nextKickoffIso) {
  if (!lastKickoffIso || !nextKickoffIso) return null;
  const a = new Date(lastKickoffIso).getTime();
  const b = new Date(nextKickoffIso).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((b - a) / (24 * 60 * 60 * 1000));
}

function restAdjustment(days) {
  if (days == null) return 0;
  if (days <= 1) return -18; // back-to-back fatigue
  if (days === 2) return -6;
  if (days >= 5) return 8; // well rested (rust offset small)
  return 0;
}

/**
 * Scoring rates (goals/points for & against per game).
 */
function ratesFromForm(form, fallbackFor = 1.2, fallbackAgainst = 1.2) {
  if (!form?.played) {
    return { for: fallbackFor, against: fallbackAgainst, sample: 0 };
  }
  return {
    for: form.gf / form.played,
    against: form.ga / form.played,
    sample: form.played
  };
}

function ratesFromStanding(standing, fallbackFor = 1.2, fallbackAgainst = 1.2) {
  if (!standing?.played) {
    return { for: fallbackFor, against: fallbackAgainst, sample: 0 };
  }
  const gf = standing.goals != null ? standing.goals : standing.gf;
  const ga = standing.against != null ? standing.against : standing.ga;
  if (gf == null || ga == null) {
    return { for: fallbackFor, against: fallbackAgainst, sample: 0 };
  }
  return { for: gf / standing.played, against: ga / standing.played, sample: standing.played };
}

/**
 * Blend form + standing rates; prefer form when sample ≥ 3.
 */
function blendedRates(form, standing, fbFor, fbAgainst) {
  const f = ratesFromForm(form, fbFor, fbAgainst);
  const s = ratesFromStanding(standing, fbFor, fbAgainst);
  if (f.sample >= 3 && s.sample >= 5) {
    return {
      for: f.for * 0.55 + s.for * 0.45,
      against: f.against * 0.55 + s.against * 0.45,
      sample: f.sample
    };
  }
  if (f.sample >= 2) return f;
  if (s.sample >= 3) return s;
  return f.sample ? f : s.sample ? s : { for: fbFor, against: fbAgainst, sample: 0 };
}

/**
 * Aggregate side strength used by older call sites + ultra engine.
 */
function strengthFromContext(ctx, side) {
  const form = side === 'home' ? ctx.homeForm : ctx.awayForm;
  const standing = side === 'home' ? ctx.homeStanding : ctx.awayStanding;
  const homeBoost = side === 'home' ? (ctx.sport === 'hockey' ? 35 : 40) : 0;
  const elo = combinedElo(standing, form, ctx.tableSize || 18, homeBoost);
  const split = splitEdge(standing, side);
  let score = (elo - BASE_ELO) / 200 + split;
  if (side === 'home') {
    const rest = restAdjustment(ctx.homeRestDays);
    score += rest / 200;
  } else {
    const rest = restAdjustment(ctx.awayRestDays);
    score += rest / 200;
  }
  return score;
}

function buildMatchStrength(ctx, match) {
  const homeBoost = ctx.sport === 'hockey' ? 35 : ctx.sport === 'basketball' ? 45 : 40;
  const homeElo =
    combinedElo(ctx.homeStanding, ctx.homeForm, ctx.tableSize || 18, homeBoost) +
    restAdjustment(ctx.homeRestDays);
  const awayElo =
    combinedElo(ctx.awayStanding, ctx.awayForm, ctx.tableSize || 18, 0) +
    restAdjustment(ctx.awayRestDays);
  const h2h =
    ctx.meetingsSummary && typeof ctx.meetingsSummary.edge === 'number'
      ? ctx.meetingsSummary.edge
      : h2hEdge(ctx.h2h, match?.home, match?.away);
  const homeAdj = homeElo + h2h * 80 + splitEdge(ctx.homeStanding, 'home') * 60;
  const awayAdj = awayElo - h2h * 80 + splitEdge(ctx.awayStanding, 'away') * 60;
  return {
    homeElo: Math.round(homeAdj),
    awayElo: Math.round(awayAdj),
    h2hEdge: h2h,
    meetingsCount: ctx.meetingsSummary?.count || (Array.isArray(ctx.h2h) ? ctx.h2h.length : 0),
    homeWin2: eloWinProb(homeAdj, awayAdj)
  };
}

module.exports = {
  clamp,
  BASE_ELO,
  eloFromStanding,
  eloFromForm,
  combinedElo,
  eloWinProb,
  threeWayFromElo,
  splitEdge,
  h2hEdge,
  restDays,
  restAdjustment,
  ratesFromForm,
  ratesFromStanding,
  blendedRates,
  strengthFromContext,
  buildMatchStrength
};
