/**
 * Last meetings / H2H aggregation — never invents scores.
 */

const { clamp } = require('./strength');

/**
 * Normalize a raw H2H list into scored meetings (home perspective of upcoming match).
 */
function summarizeMeetings(h2h, homeName, awayName, limit = 6) {
  if (!Array.isArray(h2h) || !h2h.length) {
    return {
      count: 0,
      homeWins: 0,
      draws: 0,
      awayWins: 0,
      avgTotal: null,
      recent: [],
      edge: 0
    };
  }
  const wantHome = String(homeName || '').toLowerCase();
  const wantAway = String(awayName || '').toLowerCase();
  let homeWins = 0;
  let draws = 0;
  let awayWins = 0;
  let totalGoals = 0;
  let scored = 0;
  const recent = [];

  for (const g of h2h.slice(0, limit)) {
    const score = String(g.score || '');
    const m = score.match(/(\d+)\s*[:\-]\s*(\d+)/);
    const gHome = String(g.home || '').toLowerCase();
    const homeIsListed =
      (wantHome && (gHome.includes(wantHome.slice(0, 5)) || wantHome.includes(gHome.slice(0, 5)))) ||
      !wantHome;
    let hs = null;
    let as = null;
    if (m) {
      hs = Number(m[1]);
      as = Number(m[2]);
      if (!homeIsListed) {
        const tmp = hs;
        hs = as;
        as = tmp;
      }
    }
    const row = {
      date: g.date || null,
      home: g.home,
      away: g.away,
      score: m ? `${hs}:${as}` : score || null,
      homeGoals: hs,
      awayGoals: as
    };
    recent.push(row);
    if (hs == null || as == null) continue;
    scored += 1;
    totalGoals += hs + as;
    if (hs > as) homeWins += 1;
    else if (hs < as) awayWins += 1;
    else draws += 1;
  }

  const count = recent.length;
  const edge =
    scored > 0 ? clamp((homeWins + 0.5 * draws) / scored - 0.5, -0.25, 0.25) * 0.8 : 0;

  return {
    count,
    homeWins,
    draws,
    awayWins,
    avgTotal: scored ? Math.round((totalGoals / scored) * 100) / 100 : null,
    recent,
    edge,
    scored
  };
}

/**
 * Last-meeting text for why bullets (bilingual).
 */
function meetingsBullet(summary) {
  if (!summary || !summary.count) {
    return {
      en: 'No recent meetings sample in free season data.',
      tr: 'Ücretsiz sezon verisinde yakın karşılaşma yok.'
    };
  }
  const bits = summary.recent.slice(0, 3).map((g) => {
    if (g.score) return `${g.home || '?'} ${g.score} ${g.away || '?'}`;
    return String(g.date || '').slice(0, 10) || '?';
  });
  const rec = `${summary.homeWins}-${summary.draws}-${summary.awayWins}`;
  const avg =
    summary.avgTotal != null
      ? ` · avg total ${summary.avgTotal}`
      : '';
  return {
    en: `Last meetings (${summary.count}): ${rec}${avg}. Sample: ${bits.join(' · ')}.`,
    tr: `Son karşılaşmalar (${summary.count}): ${rec}${
      summary.avgTotal != null ? ` · ort. toplam ${summary.avgTotal}` : ''
    }. Örnek: ${bits.join(' · ')}.`
  };
}

module.exports = {
  summarizeMeetings,
  meetingsBullet
};
