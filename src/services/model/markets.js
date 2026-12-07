/**
 * Sport market candidates — deeper math when context exists; graceful priors otherwise.
 */

const {
  clamp,
  threeWayFromElo,
  buildMatchStrength,
  eloWinProb
} = require('./strength');
const { buildWhyBullets, reasoningFromBullets } = require('./why');
const { poissonCdf, poissonOver, bttsYes } = require('./poisson');
const { projectedRates, formMomentum } = require('./form');
const { summarizeMeetings } = require('./meetings');

function hashStr(s) {
  let h = 0;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function withWhy(candidate, extras) {
  const bullets = buildWhyBullets({ ...extras, market: candidate.market, selection: candidate.selection });
  return {
    ...candidate,
    whyBullets: bullets,
    reasoning: reasoningFromBullets(bullets, extras.locale || 'en'),
    reasoningTr: reasoningFromBullets(bullets, 'tr'),
    reasoningEn: reasoningFromBullets(bullets, 'en')
  };
}

function footballCandidates(match, ctx, opts = {}) {
  const locale = opts.locale || 'en';
  const data = opts.data || null;
  const meetings = ctx.meetingsSummary || summarizeMeetings(ctx.h2h, match.home, match.away);
  const strength = buildMatchStrength(
    { ...ctx, sport: 'football', meetingsSummary: meetings },
    match
  );
  // Momentum nudge on 3-way (small, honest)
  const mom = (formMomentum(ctx.homeForm) - formMomentum(ctx.awayForm)) * 0.04;
  let [pH, pD, pA] = threeWayFromElo(strength.homeElo, strength.awayElo);
  pH = clamp(pH + mom, 0.12, 0.78);
  pA = clamp(pA - mom, 0.1, 0.75);
  const s3 = pH + pD + pA;
  pH /= s3;
  pD /= s3;
  pA /= s3;

  const rates = projectedRates(ctx, 1.3, 1.2);
  const expHome = rates.expHome;
  const expAway = rates.expAway;
  const expTotal = rates.expTotal;

  const pOver15 = clamp(poissonOver(1.5, expTotal), 0.35, 0.92);
  const pOver25 = clamp(poissonOver(2.5, expTotal), 0.22, 0.78);
  const pBtts = clamp(bttsYes(expHome, expAway), 0.28, 0.78);
  const pHomeFh = clamp(pH * 0.72 + 0.08, 0.18, 0.62);

  const base = {
    match,
    ctx: { ...ctx, meetingsSummary: meetings },
    data,
    strength,
    expHome,
    expAway,
    unit: 'goals',
    locale
  };

  return [
    withWhy({ market: 'Match Winner', selection: match.home, probability: pH }, base),
    withWhy({ market: 'Match Winner', selection: 'Draw', probability: pD }, base),
    withWhy({ market: 'Match Winner', selection: match.away, probability: pA }, base),
    withWhy({ market: 'First Half', selection: `${match.home} (1H)`, probability: pHomeFh }, base),
    withWhy({ market: 'BTTS', selection: 'BTTS Yes', probability: pBtts }, base),
    withWhy({ market: 'BTTS', selection: 'No BTTS', probability: 1 - pBtts }, base),
    withWhy({ market: 'Totals', selection: 'Over 1.5', probability: pOver15 }, base),
    withWhy({ market: 'Totals', selection: 'Under 1.5', probability: 1 - pOver15 }, base),
    withWhy({ market: 'Totals', selection: 'Over 2.5', probability: pOver25 }, base),
    withWhy({ market: 'Totals', selection: 'Under 2.5', probability: 1 - pOver25 }, base)
  ];
}

function basketballCandidates(match, ctx, opts = {}) {
  const locale = opts.locale || 'en';
  const data = opts.data || null;
  const hasForm = (ctx.homeForm?.played || 0) >= 2 || (ctx.awayForm?.played || 0) >= 2;
  const meetings = ctx.meetingsSummary || summarizeMeetings(ctx.h2h, match.home, match.away);
  const strength = buildMatchStrength(
    { ...ctx, sport: 'basketball', meetingsSummary: meetings },
    match
  );

  let expTotal;
  let expHome;
  let expAway;
  if (hasForm || ctx.homeStanding?.played) {
    const rates = projectedRates(ctx, 110, 110);
    expHome = clamp(rates.expHome, 85, 130);
    expAway = clamp(rates.expAway, 85, 128);
    expTotal = expHome + expAway;
  } else {
    const seed = hashStr(`${match.id}:${match.home}:${match.away}`);
    expTotal = 220 + (seed % 25) - 8;
    const homeShare = 0.48 + ((seed >> 3) % 10) / 100;
    expHome = expTotal * homeShare;
    expAway = expTotal - expHome;
  }

  const mom = (formMomentum(ctx.homeForm) - formMomentum(ctx.awayForm)) * 0.03;
  const pHome = clamp(strength.homeWin2 + mom, 0.28, 0.78);
  const pOver160 = clamp(1 / (1 + Math.exp(-(expTotal - 160) / 8)), 0.55, 0.95);
  const pOver220 = clamp(1 / (1 + Math.exp(-(expTotal - 220) / 10)), 0.35, 0.82);
  const pHomeOver80 = clamp(1 / (1 + Math.exp(-(expHome - 80) / 6)), 0.4, 0.9);
  const pAwayOver80 = clamp(1 / (1 + Math.exp(-(expAway - 80) / 6)), 0.4, 0.9);

  const base = {
    match,
    ctx: { ...ctx, meetingsSummary: meetings },
    data,
    strength,
    expHome,
    expAway,
    unit: 'points',
    locale
  };

  return [
    withWhy({ market: 'Match Winner', selection: match.home, probability: pHome }, base),
    withWhy({ market: 'Match Winner', selection: match.away, probability: 1 - pHome }, base),
    withWhy({ market: 'Totals', selection: 'Over 160', probability: pOver160 }, base),
    withWhy({ market: 'Totals', selection: 'Under 160', probability: 1 - pOver160 }, base),
    withWhy({ market: 'Totals', selection: 'Over 220', probability: pOver220 }, base),
    withWhy({ market: 'Totals', selection: 'Under 220', probability: 1 - pOver220 }, base),
    withWhy({ market: 'Team Totals', selection: `${match.home} Over 80`, probability: pHomeOver80 }, base),
    withWhy({ market: 'Team Totals', selection: `${match.away} Over 80`, probability: pAwayOver80 }, base),
    withWhy({ market: 'Team Totals', selection: `${match.home} Under 80`, probability: 1 - pHomeOver80 }, base),
    withWhy({ market: 'Team Totals', selection: `${match.away} Under 80`, probability: 1 - pAwayOver80 }, base)
  ];
}

function esportsCandidates(match, ctx, opts = {}) {
  const locale = opts.locale || 'en';
  const data = opts.data || null;
  const seed = hashStr(`${match.id}:${match.home}:${match.away}:${match.tournament || ''}`);
  let pHome;
  let strength = null;
  if ((ctx.homeForm?.played || 0) >= 2 || (ctx.awayForm?.played || 0) >= 2) {
    strength = buildMatchStrength({ ...ctx, sport: 'esports' }, match);
    pHome = clamp(strength.homeWin2, 0.32, 0.68);
  } else {
    const homeEdge = ((seed % 21) - 10) / 100;
    pHome = clamp(0.5 + homeEdge + 0.02, 0.32, 0.68);
    strength = {
      homeElo: Math.round(1500 + (pHome - 0.5) * 400),
      awayElo: Math.round(1500 - (pHome - 0.5) * 400),
      homeWin2: pHome
    };
  }
  const pAway = 1 - pHome;
  const pHomeMaps25 = clamp(pHome * 0.55 + 0.12, 0.22, 0.55);
  const pOver25Maps = clamp(0.42 + ((seed >> 5) % 16) / 100, 0.35, 0.62);
  const base = { match, ctx, data, strength, expHome: null, expAway: null, locale };

  return [
    withWhy({ market: 'Match Winner', selection: match.home, probability: pHome }, base),
    withWhy({ market: 'Match Winner', selection: match.away, probability: pAway }, base),
    withWhy({ market: 'Maps', selection: `${match.home} -1.5 maps`, probability: pHomeMaps25 }, base),
    withWhy({ market: 'Maps', selection: 'Over 2.5 maps', probability: pOver25Maps }, base),
    withWhy({ market: 'Maps', selection: 'Under 2.5 maps', probability: 1 - pOver25Maps }, base)
  ];
}

/** Ice hockey — NHL moneyline (2-way), totals, both teams score. */
function hockeyCandidates(match, ctx, opts = {}) {
  const locale = opts.locale || 'en';
  const data = opts.data || null;
  const meetings = ctx.meetingsSummary || summarizeMeetings(ctx.h2h, match.home, match.away);
  const strength = buildMatchStrength(
    { ...ctx, sport: 'hockey', meetingsSummary: meetings },
    match
  );
  const mom = (formMomentum(ctx.homeForm) - formMomentum(ctx.awayForm)) * 0.035;
  const pHome = clamp(strength.homeWin2 + mom, 0.28, 0.78);
  const pAway = 1 - pHome;

  const rates = projectedRates(ctx, 3.0, 3.0);
  const expHome = clamp(rates.expHome, 1.6, 4.4);
  const expAway = clamp(rates.expAway, 1.5, 4.2);
  const expTotal = expHome + expAway;

  // Poisson totals around 5.5 / 6.5
  const pOver55 = clamp(1 - poissonCdf(5, expTotal), 0.35, 0.82);
  const pOver65 = clamp(1 - poissonCdf(6, expTotal), 0.22, 0.7);
  const pBtts = clamp(bttsYes(expHome, expAway), 0.45, 0.88);
  const pHomeMinus15 = clamp(pHome * 0.42 + 0.08, 0.18, 0.48);

  const base = {
    match,
    ctx: { ...ctx, meetingsSummary: meetings },
    data,
    strength,
    expHome,
    expAway,
    unit: 'goals_hockey',
    locale
  };

  return [
    withWhy({ market: 'Match Winner', selection: match.home, probability: pHome }, base),
    withWhy({ market: 'Match Winner', selection: match.away, probability: pAway }, base),
    withWhy({ market: 'Totals', selection: 'Over 5.5', probability: pOver55 }, base),
    withWhy({ market: 'Totals', selection: 'Under 5.5', probability: 1 - pOver55 }, base),
    withWhy({ market: 'Totals', selection: 'Over 6.5', probability: pOver65 }, base),
    withWhy({ market: 'Totals', selection: 'Under 6.5', probability: 1 - pOver65 }, base),
    withWhy({ market: 'BTTS', selection: 'BTTS Yes', probability: pBtts }, base),
    withWhy({ market: 'BTTS', selection: 'No BTTS', probability: 1 - pBtts }, base),
    withWhy({ market: 'Puck Line', selection: `${match.home} -1.5`, probability: pHomeMinus15 }, base),
    withWhy(
      { market: 'Puck Line', selection: `${match.away} +1.5`, probability: 1 - pHomeMinus15 },
      base
    )
  ];
}

function candidatesForSport(sport, match, ctx, opts = {}) {
  if (sport === 'basketball') return basketballCandidates(match, ctx, opts);
  if (sport === 'esports') return esportsCandidates(match, ctx, opts);
  if (sport === 'hockey' || sport === 'icehockey') return hockeyCandidates(match, ctx, opts);
  return footballCandidates(match, ctx, opts);
}

module.exports = {
  footballCandidates,
  basketballCandidates,
  esportsCandidates,
  hockeyCandidates,
  candidatesForSport,
  eloWinProb
};
