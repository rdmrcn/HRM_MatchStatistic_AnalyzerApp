/**
 * Shared Poisson helpers for totals / BTTS estimates.
 */

const { clamp } = require('./strength');

function poissonPmf(k, lambda) {
  if (k < 0 || lambda < 0) return 0;
  let term = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) term *= lambda / i;
  return term;
}

/** P(X <= k) */
function poissonCdf(k, lambda) {
  let term = Math.exp(-lambda);
  let sum = term;
  for (let i = 1; i <= k; i++) {
    term *= lambda / i;
    sum += term;
  }
  return clamp(sum, 0, 1);
}

/** P(X >= n) for totals Over (n-0.5) style lines using integer threshold. */
function poissonOver(line, lambda) {
  // Over 2.5 → P(X >= 3) = 1 - P(X <= 2)
  const thresh = Math.floor(line);
  return clamp(1 - poissonCdf(thresh, lambda), 0, 1);
}

/** Independent Poisson BTTS Yes ≈ 1 - P(H=0) - P(A=0) + P(H=0,A=0) */
function bttsYes(expHome, expAway) {
  return clamp(
    1 - Math.exp(-expHome) - Math.exp(-expAway) + Math.exp(-(expHome + expAway)),
    0.05,
    0.95
  );
}

module.exports = {
  poissonPmf,
  poissonCdf,
  poissonOver,
  bttsYes
};
