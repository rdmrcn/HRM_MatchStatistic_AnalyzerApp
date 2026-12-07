/**
 * Form / rate helpers layered on top of strength.js.
 */

const { clamp, blendedRates } = require('./strength');

/**
 * Points-per-game style form score (−1..+1-ish).
 */
function formMomentum(form) {
  if (!form?.played) return 0;
  const maxPts = form.hockey ? form.played * 2 : form.played * 3;
  const pct = (form.pts || 0) / Math.max(1, maxPts);
  const gd = ((form.gf || 0) - (form.ga || 0)) / Math.max(1, form.played);
  return clamp((pct - 0.5) * 1.4 + clamp(gd, -2, 2) * 0.12, -0.55, 0.55);
}

/**
 * Attack/defense projected rates for a fixture.
 */
function projectedRates(ctx, fbFor, fbAgainst) {
  const homeR = blendedRates(ctx.homeForm, ctx.homeStanding, fbFor, fbAgainst);
  const awayR = blendedRates(ctx.awayForm, ctx.awayStanding, fbFor * 0.95, fbAgainst * 1.05);
  const expHome = clamp((homeR.for + awayR.against) / 2, fbFor * 0.35, fbFor * 2.6);
  const expAway = clamp((awayR.for + homeR.against) / 2, fbFor * 0.3, fbFor * 2.5);
  return {
    home: homeR,
    away: awayR,
    expHome,
    expAway,
    expTotal: expHome + expAway,
    sample: Math.min(homeR.sample || 0, awayR.sample || 0)
  };
}

/**
 * Squad / injury availability — honest when free sources lack data.
 */
function squadAvailability(ctx) {
  const hasLineups = Boolean(ctx.lineups || ctx.hasLineups);
  return {
    hasLineups,
    lineupsNote:
      ctx.lineupsNote ||
      (hasLineups
        ? 'Lineups published for this match.'
        : 'Lineups not published yet (or free source has none).'),
    injuries: null,
    injuriesAvailable: false,
    injuriesNote:
      ctx.injuriesNote ||
      'Injuries/absences: free lists unavailable — not factored into the model.'
  };
}

module.exports = {
  formMomentum,
  projectedRates,
  squadAvailability
};
