/**
 * Suggested tab — today's unfinished matches bucketed into
 * Safe / Medium / Medium-Hard / Hard (mapped onto tightened win-rate bands).
 */

const { getCatalog } = require('../data/catalog');
const { getTodayMatches, getUpcomingNotStarted, matchHasStarted } = require('./matches');
const {
  analyzeMatchSuggested,
  SUGGESTED_BANDS,
  SUGGESTED_BAND_ORDER,
  RISK_THRESHOLDS
} = require('./analysis');
const { t } = require('../i18n/messages');

const MAX_MATCHES = 14;
/** When today has no not-started fixtures, look ahead one matchweek. */
const UPCOMING_MS = 7 * 24 * 60 * 60 * 1000;

function unlockedLeagues(keys) {
  const catalog = getCatalog({
    hasHighlightly: Boolean(keys.highlightly),
    hasOddsApi: Boolean(keys.oddsApi),
    hasPandascore: Boolean(keys.pandascore),
    locale: 'en'
  });
  const leagues = [];
  for (const sport of catalog.sports) {
    for (const country of sport.countries) {
      if (!country.unlocked) continue;
      for (const league of country.leagues) {
        leagues.push({
          ...league,
          sport: league.sport || sport.id,
          countryId: country.id,
          countryName: country.name
        });
      }
    }
  }
  // Prefer key-free OpenLiga + NHL first so Suggested works without API keys.
  leagues.sort((a, b) => {
    const rank = (p) => (p === 'openligadb' || p === 'nhlapi' ? 0 : 1);
    return rank(a.provider) - rank(b.provider) || String(a.id).localeCompare(String(b.id));
  });
  return leagues;
}

async function collectTodayUnfinished(keys, opts = {}) {
  const dayOffset = Number.isFinite(Number(opts.dayOffset)) ? Math.max(0, Math.min(2, Math.trunc(Number(opts.dayOffset)))) : 0;
  const dayOpts = { dayOffset };
  const leagues = unlockedLeagues(keys);
  const matches = [];
  const sources = new Set();
  const errors = [];

  for (const league of leagues) {
    try {
      const res = await getTodayMatches(league.id, keys, dayOpts);
      if (!res.ok) {
        if (res.locked) continue;
        errors.push({ leagueId: league.id, error: res.error || 'fetch failed' });
        continue;
      }
      if (res.source) sources.add(res.source);
      for (const m of res.matches || []) {
        if (m.finished || matchHasStarted(m)) continue;
        matches.push({
          ...m,
          leagueId: m.leagueId || league.id,
          leagueName: m.leagueName || league.name,
          sport: m.sport || league.sport
        });
      }
    } catch (e) {
      errors.push({ leagueId: league.id, error: e.message || String(e) });
    }
  }

  let used = matches;
  let usedUpcomingWindow = false;

  // Day 0 only: between matchdays OpenLiga may hold started leftovers — peek ahead.
  if (!used.length && dayOffset === 0) {
    for (const league of leagues) {
      try {
        const res = await getUpcomingNotStarted(league.id, keys, { withinMs: UPCOMING_MS });
        if (!res.ok) continue;
        if (res.source) sources.add(res.source);
        for (const m of res.matches || []) {
          used.push({
            ...m,
            leagueId: m.leagueId || league.id,
            leagueName: m.leagueName || league.name,
            sport: m.sport || league.sport
          });
        }
      } catch (e) {
        errors.push({ leagueId: league.id, error: e.message || String(e) });
      }
    }
    if (used.length) usedUpcomingWindow = true;
  }

  const seen = new Set();
  used = used.filter((m) => {
    const id = String(m.id);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  used.sort((a, b) => {
    const ta = a.kickoff ? new Date(a.kickoff).getTime() : Number.MAX_SAFE_INTEGER;
    const tb = b.kickoff ? new Date(b.kickoff).getTime() : Number.MAX_SAFE_INTEGER;
    return ta - tb;
  });

  if (used.length > MAX_MATCHES) used = used.slice(0, MAX_MATCHES);

  return {
    matches: used,
    sources: [...sources],
    errors,
    leagueCount: leagues.length,
    usedUpcomingWindow,
    dayOffset
  };
}

function emptyBands() {
  const out = {};
  for (const id of SUGGESTED_BAND_ORDER) out[id] = [];
  return out;
}

function applyOptionalThreshold(list, threshold) {
  if (threshold == null || Number.isNaN(Number(threshold))) return list;
  const min = Number(threshold);
  return list.filter((s) => Number(s.probabilityRaw != null ? s.probabilityRaw : s.probability / 100) >= min);
}

function bandMeta(locale) {
  const loc = locale === 'en' ? 'en' : 'tr';
  const labels =
    loc === 'tr'
      ? {
          safe: { label: 'Güvenli', blurb: 'Modelin en güvenilir yüksek olasılıklı seçimleri — kaybetmez demek değil.' },
          medium: {
            label: 'Orta',
            blurb: 'Hâlâ güçlü; Safe’ten biraz daha düşük bar (Moderate). Geçmiş 7/10 hedefi bu banda bakılır.'
          },
          mediumHard: {
            label: 'Orta-Zor',
            blurb: 'Moderate ile Bold arasında orta esnetme. Geçmiş Moderate 7/10 skor kartına bağlanır.'
          },
          hard: {
            label: 'Zor Risk',
            blurb: 'Düşük isabet / yalnızca araştırma (Bold–Longshot). Hobi isabet hedefi için değil.'
          }
        }
      : {
          safe: { label: 'Safe', blurb: 'Highest-confidence high-probability picks by the model — never “cannot lose”.' },
          medium: {
            label: 'Medium',
            blurb: 'Still strong; slightly lower bar than Safe (Moderate). History 7/10 target maps here.'
          },
          mediumHard: {
            label: 'Medium-Hard',
            blurb: 'Mid stretch between Moderate and Bold. Ties to History Moderate 7/10 scorecard.'
          },
          hard: {
            label: 'Hard Risk',
            blurb: 'Low win-rate / research only (Bold–Longshot). Not for hobby hit-rate goals.'
          }
        };

  return SUGGESTED_BAND_ORDER.map((id) => {
    const cfg = SUGGESTED_BANDS[id];
    return {
      id,
      label: labels[id].label,
      blurb: labels[id].blurb,
      research: Boolean(cfg.research),
      min: cfg.min,
      max: cfg.max,
      defaultThreshold: cfg.defaultThreshold,
      historyRiskLevel: cfg.historyRiskLevel,
      riskLevel: cfg.riskLevel
    };
  });
}

/**
 * Build Suggested shortlist for today's unfinished matches.
 * @param {object} keys API keys
 * @param {string} locale
 * @param {object} [opts]
 * @param {Record<string, number|null>} [opts.thresholds] optional per-band min probability gates
 */
async function buildSuggestedToday(keys, locale = 'tr', opts = {}) {
  const loc = locale === 'en' ? 'en' : 'tr';
  const dayOffset = Number.isFinite(Number(opts.dayOffset)) ? Math.max(0, Math.min(2, Math.trunc(Number(opts.dayOffset)))) : 0;
  const collected = await collectTodayUnfinished(keys, { dayOffset });
  const byBand = emptyBands();
  const analyzed = [];
  const skipped = [];

  for (const match of collected.matches) {
    try {
      const res = await analyzeMatchSuggested(match, keys, loc);
      if (!res.ok) {
        skipped.push({ matchId: match.id, error: res.error || 'analyze failed', locked: res.locked });
        continue;
      }
      analyzed.push({
        matchId: match.id,
        matchLabel: `${match.home} vs ${match.away}`,
        leagueName: match.leagueName
      });
      for (const id of SUGGESTED_BAND_ORDER) {
        const extras = res.byBand[id] || [];
        for (const s of extras) byBand[id].push(s);
      }
    } catch (e) {
      skipped.push({ matchId: match.id, error: e.message || String(e) });
    }
  }

  // Rank each band: probability first (Safe especially prefers single high-prob legs — already perMatch=1).
  for (const id of SUGGESTED_BAND_ORDER) {
    byBand[id].sort(
      (a, b) =>
        Number(b.probabilityRaw || 0) - Number(a.probabilityRaw || 0) ||
        String(a.matchLabel).localeCompare(String(b.matchLabel))
    );
    const cfg = SUGGESTED_BANDS[id];
    if (byBand[id].length > cfg.maxItems) byBand[id] = byBand[id].slice(0, cfg.maxItems);
  }

  const thresholdsIn = opts.thresholds || {};
  const filtered = {};
  const activeThresholds = {};
  for (const id of SUGGESTED_BAND_ORDER) {
    const cfg = SUGGESTED_BANDS[id];
    const raw =
      thresholdsIn[id] !== undefined
        ? thresholdsIn[id]
        : cfg.defaultThreshold;
    const gate = raw == null || raw === '' || raw === 'off' ? null : Number(raw);
    activeThresholds[id] = Number.isFinite(gate) ? gate : null;
    filtered[id] = applyOptionalThreshold(byBand[id], activeThresholds[id]);
  }

  return {
    ok: true,
    day: new Date().toISOString().slice(0, 10),
    matchCount: collected.matches.length,
    analyzedCount: analyzed.length,
    sources: collected.sources,
    leagueCount: collected.leagueCount,
    usedUpcomingWindow: Boolean(collected.usedUpcomingWindow),
    bands: bandMeta(loc),
    byBand: filtered,
    thresholds: activeThresholds,
    bandConfig: SUGGESTED_BANDS,
    riskThresholds: RISK_THRESHOLDS,
    defaultBand: 'safe',
    disclaimer: t(loc, 'disclaimer'),
    winRateNote: t(loc, 'winRateNote'),
    note:
      loc === 'tr'
        ? 'Önerilen: o günün analizinden “oynamaya değer” kısa liste. Güvenli = modelin en güvenilir seçimleri — kaybetmez iddiası yok.'
        : 'Suggested: optimum “worth playing” shortlist from that day’s analysis. Safe = most trustworthy by model — never “cannot lose”.',
    hardResearchNote:
      loc === 'tr'
        ? 'Zor Risk / Cesur–Uzun bahis: düşük isabet — yalnızca araştırma.'
        : 'Hard Risk / Bold–Longshot: low win-rate — research only.',
    upcomingNote: collected.usedUpcomingWindow
      ? loc === 'tr'
        ? 'Bugün başlamamış maç kalmadı — sonraki 7 gündeki bitmemiş fikstürler listeleniyor.'
        : 'No not-started matches left today — showing unfinished fixtures in the next 7 days.'
      : null,
    errors: collected.errors,
    skipped,
    analyzed
  };
}

module.exports = {
  buildSuggestedToday,
  unlockedLeagues,
  SUGGESTED_BANDS,
  SUGGESTED_BAND_ORDER,
  MAX_MATCHES
};
