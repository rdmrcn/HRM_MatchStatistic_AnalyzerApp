/**
 * Sport market candidates — deeper math when context exists; graceful priors otherwise.
 */

const {
  clamp,
  threeWayFromElo,
  blendedRates,
  buildMatchStrength,
  eloWinProb
} = require('./strength');
const { buildWhyBullets, reasoningFromBullets } = require('./why');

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
  const strength = buildMatchStrength({ ...ctx, sport: 'football' }, match);
  const [pH, pD, pA] = threeWayFromElo(strength.homeElo, strength.awayElo);

  const homeR = blendedRates(ctx.homeForm, ctx.homeStanding, 1.3, 1.2);
  const awayR = blendedRates(ctx.awayForm, ctx.awayStanding, 1.1, 1.3);
  const expHome = clamp((homeR.for + awayR.against) / 2, 0.4, 3.2);
  const expAway = clamp((awayR.for + homeR.against) / 2, 0.4, 3.0);
  const expTotal = expHome + expAway;

  const pOver15 = clamp(1 - Math.exp(-expTotal) * (1 + expTotal), 0.35, 0.92);
  const pOver25 = clamp(1 - Math.exp(-expTotal) * (1 + expTotal + (expTotal * expTotal) / 2), 0.22, 0.78);
  const pBtts = clamp(
    1 - Math.exp(-expHome) - Math.exp(-expAway) + Math.exp(-(expHome + expAway)),
    0.28,
    0.78
  );
  const pHomeFh = clamp(pH * 0.72 + 0.08, 0.18, 0.62);

  const base = { match, ctx, data, strength, expHome, expAway, unit: 'goals', locale };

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
  const strength = buildMatchStrength({ ...ctx, sport: 'basketball' }, match);

  let expTotal;
  let expHome;
  let expAway;
  if (hasForm || ctx.homeStanding?.played) {
    const homeR = blendedRates(ctx.homeForm, ctx.homeStanding, 110, 110);
    const awayR = blendedRates(ctx.awayForm, ctx.awayStanding, 108, 112);
    expHome = clamp((homeR.for + awayR.against) / 2, 85, 130);
    expAway = clamp((awayR.for + homeR.against) / 2, 85, 128);
    expTotal = expHome + expAway;
  } else {
    const seed = hashStr(`${match.id}:${match.home}:${match.away}`);
    expTotal = 220 + (seed % 25) - 8;
    const homeShare = 0.48 + ((seed >> 3) % 10) / 100;
    expHome = expTotal * homeShare;
    expAway = expTotal - expHome;
  }

  const pHome = clamp(strength.homeWin2, 0.28, 0.78);
  const pOver160 = clamp(1 / (1 + Math.exp(-(expTotal - 160) / 8)), 0.55, 0.95);
  const pOver220 = clamp(1 / (1 + Math.exp(-(expTotal - 220) / 10)), 0.35, 0.82);
  const pHomeOver80 = clamp(1 / (1 + Math.exp(-(expHome - 80) / 6)), 0.4, 0.9);
  const pAwayOver80 = clamp(1 / (1 + Math.exp(-(expAway - 80) / 6)), 0.4, 0.9);

  const base = { match, ctx, data, strength, expHome, expAway, unit: 'points', locale };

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
  const strength = buildMatchStrength({ ...ctx, sport: 'hockey' }, match);
  const pHome = clamp(strength.homeWin2, 0.28, 0.78);
  const pAway = 1 - pHome;

  const homeR = blendedRates(ctx.homeForm, ctx.homeStanding, 3.0, 3.0);
  const awayR = blendedRates(ctx.awayForm, ctx.awayStanding, 2.9, 3.1);
  const expHome = clamp((homeR.for + awayR.against) / 2, 1.6, 4.4);
  const expAway = clamp((awayR.for + homeR.against) / 2, 1.5, 4.2);
  const expTotal = expHome + expAway;

  // Poisson-ish totals around 5.5 / 6.5
  const pOver55 = clamp(1 - poissonCdf(5, expTotal), 0.35, 0.82);
  const pOver65 = clamp(1 - poissonCdf(6, expTotal), 0.22, 0.7);
  const pBtts = clamp(
    1 - Math.exp(-expHome) - Math.exp(-expAway) + Math.exp(-(expHome + expAway)),
    0.45,
    0.88
  );
  const pHomeMinus15 = clamp(pHome * 0.42 + 0.08, 0.18, 0.48);

  const base = { match, ctx, data, strength, expHome, expAway, unit: 'goals_hockey', locale };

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

function poissonCdf(k, lambda) {
  // P(X <= k) for Poisson
  let term = Math.exp(-lambda);
  let sum = term;
  for (let i = 1; i <= k; i++) {
    term *= lambda / i;
    sum += term;
  }
  return clamp(sum, 0, 1);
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
