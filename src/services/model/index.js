/**
 * Ultra analysis engine — modular match math.
 * Factors: Elo-like strength, form, table, H2H/last meetings, home/away splits,
 * rest, scoring rates (Poisson), squad/lineups when free, injuries (honest unavailable).
 */

const strength = require('./strength');
const markets = require('./markets');
const why = require('./why');
const poisson = require('./poisson');
const meetings = require('./meetings');
const form = require('./form');

function enrichContext(ctx, match) {
  const meetingsSummary = meetings.summarizeMeetings(ctx.h2h, match?.home, match?.away);
  const squad = form.squadAvailability(ctx);
  const homeMom = form.formMomentum(ctx.homeForm);
  const awayMom = form.formMomentum(ctx.awayForm);
  return {
    ...ctx,
    meetingsSummary,
    hasLineups: squad.hasLineups,
    lineupsNote: squad.lineupsNote,
    injuries: squad.injuries,
    injuriesAvailable: squad.injuriesAvailable,
    injuriesNote: squad.injuriesNote,
    homeMomentum: homeMom,
    awayMomentum: awayMom
  };
}

module.exports = {
  ...strength,
  ...markets,
  ...why,
  ...poisson,
  ...meetings,
  ...form,
  enrichContext,
  candidatesForSport: markets.candidatesForSport,
  buildWhyBullets: why.buildWhyBullets,
  buildMatchStrength: strength.buildMatchStrength
};
