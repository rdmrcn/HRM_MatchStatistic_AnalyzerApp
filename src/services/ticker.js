/**
 * Live bottom ticker — today's unfinished matches from top popular leagues.
 * Odds only when The Odds API (or provider) returns a real price — never invented.
 */

const { getCatalog, findLeague } = require('../data/catalog');
const { getTodayMatches, getUpcomingNotStarted, matchHasStarted } = require('./matches');
const { oddsApiGet } = require('./providers');

/** Priority popular leagues for the ticker (key-free first). */
const POPULAR_LEAGUE_IDS = [
  'bl1',
  'nhl',
  'bl2',
  'uefa-ucl',
  'eng-pl',
  'eng-championship',
  'esp-laliga',
  'fra-ligue1',
  'tur-superlig',
  'nba',
  'bl3'
];

const UPCOMING_MS = 36 * 60 * 60 * 1000;
const MAX_ITEMS = 18;

function unlockedPopularLeagues(keys) {
  const catalog = getCatalog({
    hasHighlightly: Boolean(keys.highlightly),
    hasOddsApi: Boolean(keys.oddsApi),
    hasPandascore: Boolean(keys.pandascore),
    locale: 'en'
  });
  const byId = new Map();
  for (const sport of catalog.sports) {
    for (const country of sport.countries) {
      if (!country.unlocked) continue;
      for (const league of country.leagues) {
        byId.set(league.id, {
          ...league,
          sport: league.sport || sport.id,
          countryId: country.id,
          countryName: country.name,
          unlocked: true
        });
      }
    }
  }
  const ordered = [];
  for (const id of POPULAR_LEAGUE_IDS) {
    if (byId.has(id)) ordered.push(byId.get(id));
  }
  // Also append any other unlocked top-tier leftovers (rare)
  for (const [id, league] of byId) {
    if (!POPULAR_LEAGUE_IDS.includes(id) && (league.provider === 'openligadb' || league.provider === 'nhlapi')) {
      ordered.push(league);
    }
  }
  return ordered;
}

function formatKickClock(iso, locale) {
  if (!iso) return locale === 'tr' ? 'Saat belirsiz' : 'TBD';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 16);
  try {
    return new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {
      timeZone: 'Europe/Istanbul',
      hour: '2-digit',
      minute: '2-digit'
    }).format(d);
  } catch {
    return d.toISOString().slice(11, 16);
  }
}

/**
 * Best-effort H2H book price for a match — only real Odds API rows.
 * Returns null when unavailable (UI must show “oran yok”, never invent).
 */
async function lookupBookMoneyline(match, keys, cache) {
  if (!keys.oddsApi) return null;
  const sportKey =
    match.sport === 'hockey' || match.sport === 'icehockey'
      ? 'icehockey_nhl'
      : match.sport === 'basketball'
        ? 'basketball_nba'
        : match.leagueId === 'bl1'
          ? 'soccer_germany_bundesliga'
          : match.leagueId === 'bl2'
            ? 'soccer_germany_bundesliga2'
            : match.leagueId === 'eng-pl'
              ? 'soccer_epl'
              : match.leagueId === 'eng-championship'
                ? 'soccer_efl_champ'
                : match.leagueId === 'uefa-ucl'
                  ? 'soccer_uefa_champs_league'
                  : null;
  if (!sportKey) return null;
  if (!cache[sportKey]) {
    const res = await oddsApiGet(
      `/v4/sports/${sportKey}/odds?regions=eu&markets=h2h&oddsFormat=decimal`,
      keys.oddsApi
    );
    cache[sportKey] = res.ok && Array.isArray(res.data) ? res.data : [];
  }
  const list = cache[sportKey] || [];
  const hit = list.find((g) => {
    const home = (g.home_team || '').toLowerCase();
    const away = (g.away_team || '').toLowerCase();
    const mh = String(match.home || '').toLowerCase();
    const ma = String(match.away || '').toLowerCase();
    return (
      (home.includes(mh.slice(0, 5)) || mh.includes(home.slice(0, 5))) &&
      (away.includes(ma.slice(0, 5)) || ma.includes(away.slice(0, 5)))
    );
  });
  if (!hit) return null;
  const bk = (hit.bookmakers || [])[0];
  const market = (bk?.markets || []).find((m) => m.key === 'h2h');
  if (!market?.outcomes?.length) return null;
  const homeOut = market.outcomes.find((o) =>
    String(o.name || '')
      .toLowerCase()
      .includes(String(match.home || '').toLowerCase().slice(0, 5))
  );
  const awayOut = market.outcomes.find((o) =>
    String(o.name || '')
      .toLowerCase()
      .includes(String(match.away || '').toLowerCase().slice(0, 5))
  );
  if (!homeOut?.price && !awayOut?.price) return null;
  return {
    home: homeOut?.price ?? null,
    away: awayOut?.price ?? null,
    bookmaker: bk?.title || null
  };
}

async function buildLiveTicker(keys = {}, locale = 'tr', opts = {}) {
  const loc = locale === 'en' ? 'en' : 'tr';
  const dayOffset = Number.isFinite(Number(opts.dayOffset)) ? Math.max(0, Math.min(2, Math.trunc(Number(opts.dayOffset)))) : 0;
  const dayOpts = { dayOffset };
  const leagues = unlockedPopularLeagues(keys);
  const matches = [];
  const sources = new Set();
  const errors = [];

  // Key-free first, then at most a few Highlightly leagues — shared cache/dedupe
  // with Maçlar so ticker + match list do not hammer the same endpoint.
  const keyFree = leagues.filter((l) => l.provider === 'openligadb' || l.provider === 'nhlapi');
  const keyed = leagues.filter((l) => l.provider !== 'openligadb' && l.provider !== 'nhlapi');
  const ordered = [...keyFree, ...keyed.slice(0, 3)];

  for (const league of ordered) {
    try {
      const res = await getTodayMatches(league.id, keys, dayOpts);
      if (!res.ok) {
        if (!res.locked) errors.push({ leagueId: league.id, error: res.error || 'fetch failed' });
        // On Highlightly 429, stop further keyed leagues this tick (cooldown + cache cover rest)
        if (res.rateLimited && league.provider === 'highlightly') break;
        continue;
      }
      if (res.source) sources.add(res.source);
      for (const m of res.matches || []) {
        if (m.finished) continue;
        // Include live (started unfinished) + not-started — “today’s unfinished”
        matches.push({
          ...m,
          leagueId: m.leagueId || league.id,
          leagueName: m.leagueName || league.name,
          sport: m.sport || league.sport,
          provider: m.provider || league.provider
        });
      }
    } catch (e) {
      errors.push({ leagueId: league.id, error: e.message || String(e) });
    }
  }

  // If selected day is empty for key-free leagues on Day 0, peek next ~36h unfinished
  if (!matches.length && dayOffset === 0) {
    for (const league of leagues.slice(0, 4)) {
      try {
        const res = await getUpcomingNotStarted(league.id, keys, { withinMs: UPCOMING_MS });
        if (!res.ok) continue;
        if (res.source) sources.add(res.source);
        for (const m of res.matches || []) {
          matches.push({
            ...m,
            leagueId: m.leagueId || league.id,
            leagueName: m.leagueName || league.name,
            sport: m.sport || league.sport,
            provider: m.provider || league.provider
          });
        }
      } catch (e) {
        errors.push({ leagueId: league.id, error: e.message || String(e) });
      }
    }
  }

  // Prefer soonest kickoff; live games first
  matches.sort((a, b) => {
    const liveA = matchHasStarted(a) && !a.finished ? 0 : 1;
    const liveB = matchHasStarted(b) && !b.finished ? 0 : 1;
    if (liveA !== liveB) return liveA - liveB;
    return new Date(a.kickoff || 0) - new Date(b.kickoff || 0);
  });

  const sliced = matches.slice(0, MAX_ITEMS);
  const oddsCache = {};
  const items = [];

  for (const m of sliced) {
    const live = matchHasStarted(m) && !m.finished;
    let odds = null;
    try {
      odds = await lookupBookMoneyline(m, keys, oddsCache);
    } catch {
      odds = null;
    }
    const oddsLabel =
      odds && (odds.home != null || odds.away != null)
        ? `${odds.home != null ? odds.home : '—'} / ${odds.away != null ? odds.away : '—'}`
        : null;
    items.push({
      id: m.id,
      matchId: m.id,
      home: m.home,
      away: m.away,
      homeAbbrev: m.homeAbbrev || null,
      awayAbbrev: m.awayAbbrev || null,
      homeId: m.homeId,
      awayId: m.awayId,
      kickoff: m.kickoff,
      kickoffLabel: formatKickClock(m.kickoff, loc),
      leagueId: m.leagueId,
      leagueName: m.leagueName,
      sport: m.sport,
      provider: m.provider,
      started: Boolean(m.started || live),
      finished: Boolean(m.finished),
      notStarted: Boolean(m.notStarted) && !live,
      live,
      statusLabel: live
        ? loc === 'tr'
          ? 'CANLI'
          : 'LIVE'
        : loc === 'tr'
          ? 'YAKINDA'
          : 'UPCOMING',
      oddsHome: odds?.home ?? null,
      oddsAway: odds?.away ?? null,
      oddsLabel,
      oddsNote: oddsLabel
        ? odds.bookmaker || 'Odds API'
        : loc === 'tr'
          ? 'Oran yok'
          : 'No odds',
      label: `${m.home} vs ${m.away}`,
      tickerText:
        loc === 'tr'
          ? `${m.leagueName || ''} · ${m.home} – ${m.away} · ${formatKickClock(m.kickoff, loc)}${
              oddsLabel ? ` · ${oddsLabel}` : ' · oran yok'
            }`
          : `${m.leagueName || ''} · ${m.home} vs ${m.away} · ${formatKickClock(m.kickoff, loc)}${
              oddsLabel ? ` · ${oddsLabel}` : ' · no odds'
            }`
    });
  }

  return {
    ok: true,
    items,
    count: items.length,
    sources: [...sources],
    errors,
    refreshedAt: new Date().toISOString(),
    dayOffset,
    emptyNote:
      items.length === 0
        ? loc === 'tr'
          ? 'Seçilen günde popüler liglerde bitmemiş maç yok (skor uydurulmaz).'
          : 'No unfinished matches in popular leagues for the selected day (scores are never invented).'
        : null,
    title: loc === 'tr' ? 'Canlı bant' : 'Live ticker',
    subtitle:
      loc === 'tr'
        ? 'Seçilen günün bitmemiş maçları · tıkla → analiz'
        : 'Selected day’s unfinished matches · click → analyze'
  };
}

function resolveTickerMatch(item) {
  if (!item) return null;
  const found = item.leagueId ? findLeague(item.leagueId) : null;
  return {
    match: {
      id: String(item.matchId || item.id),
      home: item.home,
      away: item.away,
      homeAbbrev: item.homeAbbrev || null,
      awayAbbrev: item.awayAbbrev || null,
      homeId: item.homeId,
      awayId: item.awayId,
      kickoff: item.kickoff,
      leagueId: item.leagueId,
      leagueName: item.leagueName,
      sport: item.sport,
      provider: item.provider,
      started: item.started,
      finished: item.finished,
      notStarted: item.notStarted
    },
    league: found?.league || null,
    country: found?.country || null,
    sport: found?.sport || item.sport || null
  };
}

module.exports = {
  buildLiveTicker,
  resolveTickerMatch,
  POPULAR_LEAGUE_IDS
};
