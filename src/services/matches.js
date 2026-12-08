const { findLeague, highlightlyUnlockProbeShape } = require('../data/catalog');
const {
  openLigaGet,
  highlightlyGet,
  oddsApiGet,
  pandascoreGet,
  nhlGet,
  todayIso,
  dayIsoOffset,
  seasonYearForOpenLiga,
  highlightlyCooldownRemainingMs,
  noteHighlightlyRateLimit
} = require('./providers');
const { readCacheFreshOrStale, writeCache } = require('./cache');

/** Fresh fixture TTL; stale window reused after 429 (never invent). */
const HIGHLIGHTLY_FRESH_MS = 20 * 60 * 1000;
const HIGHLIGHTLY_STALE_MS = 6 * 60 * 60 * 1000;

/** Deduplicate concurrent Highlightly league/day fetches (ticker + Maçlar). */
const highlightlyInflight = new Map();

const RATE_LIMIT_MSG =
  'Highlightly limit aşıldı — biraz bekleyin. Önbellekte maç yok / Rate limit hit — please wait. No cached fixtures.';
const RATE_LIMIT_STALE_NOTE =
  'Highlightly limit (429) — önbellekteki fikstür gösteriliyor / showing cached fixtures';
const MISSING_HIGHLIGHTLY_MSG =
  'Highlightly anahtarı yok (Kurulum). / Highlightly key missing (Setup).';
const MISSING_ODDS_MSG =
  'Odds API anahtarı yok veya geçersiz — the-odds-api.com / Odds API key missing or invalid.';
const NO_FIXTURES_MSG =
  'Seçilen günde bitmemiş maç yok (kaynaklar boş döndü; uydurulmaz). / No unfinished fixtures for that day from live sources.';

function isFinishedOpenLiga(match) {
  if (match.matchIsFinished === true) return true;
  const results = match.matchResults || [];
  return results.some((r) => r.resultTypeID === 2 || r.resultName === 'Endergebnis');
}

function mapOpenLigaMatch(m, league) {
  const kickoff = m.matchDateTimeUTC || m.matchDateTime;
  const finished = isFinishedOpenLiga(m);
  const started = !finished && kickoff && new Date(kickoff).getTime() <= Date.now();
  return {
    id: String(m.matchID),
    leagueId: league.id,
    leagueName: league.name,
    sport: 'football',
    home: m.team1?.teamName || 'Home',
    away: m.team2?.teamName || 'Away',
    homeId: m.team1?.teamId,
    awayId: m.team2?.teamId,
    kickoff,
    finished,
    started: Boolean(started),
    notStarted: !finished && !started,
    score:
      finished && (m.matchResults || []).length
        ? (() => {
            const end =
              (m.matchResults || []).find((r) => r.resultTypeID === 2) ||
              m.matchResults[m.matchResults.length - 1];
            return end ? `${end.pointsTeam1}:${end.pointsTeam2}` : null;
          })()
        : null,
    provider: 'openligadb',
    rawHint: { group: m.group?.groupName, location: m.location?.locationStadium }
  };
}

function sameLocalDay(iso, dayIso) {
  if (!iso) return false;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).startsWith(dayIso);
  try {
    const s = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Istanbul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(d);
    return s === dayIso;
  } catch {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}` === dayIso;
  }
}

function resolveDay(opts = {}) {
  if (opts.day && /^\d{4}-\d{2}-\d{2}$/.test(String(opts.day))) return String(opts.day);
  const offset = Number(opts.dayOffset);
  if (Number.isFinite(offset)) return dayIsoOffset(Math.max(0, Math.min(2, Math.trunc(offset))));
  return todayIso();
}

async function getOpenLigaToday(league, opts = {}) {
  const day = resolveDay(opts);
  const season = seasonYearForOpenLiga();
  const shortcut = league.shortcut || league.openligaFallback;
  if (!shortcut) {
    return { ok: false, error: 'OpenLigaDB shortcut missing', matches: [], day };
  }
  const seasonRes = await openLigaGet(`getmatchdata/${shortcut}/${season}`, {
    cacheKey: `oldb-season-${shortcut}-${season}`,
    maxAgeMs: 6 * 60 * 60 * 1000
  });
  if (!seasonRes.ok) {
    const cur = await openLigaGet(`getmatchdata/${shortcut}`, {
      cacheKey: `oldb-current-${shortcut}`,
      maxAgeMs: 15 * 60 * 1000
    });
    if (!cur.ok) return { ok: false, error: seasonRes.error || cur.error, matches: [], day };
    const matches = (Array.isArray(cur.data) ? cur.data : [])
      .map((m) => mapOpenLigaMatch(m, league))
      .filter((m) => !m.finished && sameLocalDay(m.kickoff, day));
    return { ok: true, matches, source: 'openligadb-current', note: seasonRes.error, day };
  }

  let matches = (Array.isArray(seasonRes.data) ? seasonRes.data : [])
    .map((m) => mapOpenLigaMatch(m, league))
    .filter((m) => !m.finished && sameLocalDay(m.kickoff, day));

  if (matches.length === 0) {
    const cur = await openLigaGet(`getmatchdata/${shortcut}`, {
      cacheKey: `oldb-current-${shortcut}`,
      maxAgeMs: 10 * 60 * 1000
    });
    if (cur.ok) {
      matches = (Array.isArray(cur.data) ? cur.data : [])
        .map((m) => mapOpenLigaMatch(m, league))
        .filter((m) => !m.finished && sameLocalDay(m.kickoff, day));
    }
  }

  return {
    ok: true,
    matches,
    source: seasonRes.cached ? 'openligadb-cache' : 'openligadb',
    season,
    day
  };
}

const FINISHED_STATES = new Set([
  'finished',
  'finished after penalties',
  'finished after extra time',
  'awarded',
  'cancelled',
  'canceled',
  'postponed',
  'abandoned',
  'ft',
  'aet',
  'pen',
  'wo'
]);

const LIVE_STATES = new Set([
  'first half',
  'second half',
  'half time',
  'extra time',
  'break time',
  'penalties',
  'suspended',
  'interrupted',
  'in progress',
  'live',
  '1h',
  '2h',
  'ht',
  'et'
]);

function highlightlyState(m) {
  return (
    m.state?.description ||
    m.status?.long ||
    m.status?.short ||
    m.status ||
    m.fixture?.status?.long ||
    m.fixture?.status?.short ||
    ''
  )
    .toString()
    .toLowerCase()
    .trim();
}

function mapHighlightlyMatch(m, league) {
  const home = m.homeTeam?.name || m.home?.name || m.teams?.home?.name || m.home_team || 'Home';
  const away = m.awayTeam?.name || m.away?.name || m.teams?.away?.name || m.away_team || 'Away';
  const kickoff = m.date || m.startTime || m.kickoff || m.utcDate || m.fixture?.date;
  const status = highlightlyState(m);
  const finished = FINISHED_STATES.has(status) || [...FINISHED_STATES].some((s) => status.includes(s));
  const live = LIVE_STATES.has(status) || [...LIVE_STATES].some((s) => status.includes(s));
  const kickoffMs = kickoff ? new Date(kickoff).getTime() : NaN;
  const started = finished || live || (!Number.isNaN(kickoffMs) && kickoffMs <= Date.now() && status !== 'not started' && status !== 'to be announced');
  const score = m.state?.score?.current || m.score?.fulltime || null;
  return {
    id: String(m.id || m.matchId || m.fixture?.id || `${home}-${away}-${kickoff}`),
    leagueId: league.id,
    leagueName: league.name,
    sport: league.sport || 'football',
    home,
    away,
    kickoff,
    finished,
    started: Boolean(started && !finished) || finished,
    notStarted: !finished && !live && (status === 'not started' || status === 'to be announced' || (!live && !finished && kickoffMs > Date.now())),
    score,
    provider: 'highlightly',
    state: status
  };
}

function oddsSportKeyForLeague(leagueId) {
  switch (leagueId) {
    case 'eng-pl':
      return 'soccer_epl';
    case 'eng-championship':
      return 'soccer_efl_champ';
    case 'uefa-ucl':
      return 'soccer_uefa_champs_league';
    case 'esp-laliga':
      return 'soccer_spain_la_liga';
    case 'fra-ligue1':
      return 'soccer_france_ligue_one';
    case 'tur-superlig':
      return 'soccer_turkey_super_league';
    case 'nba':
    case 'nba-east':
    case 'nba-west':
      return 'basketball_nba';
    default:
      return null;
  }
}

function mapOddsApiEvent(ev, league) {
  const home = ev.home_team || 'Home';
  const away = ev.away_team || 'Away';
  const kickoff = ev.commence_time;
  const kickoffMs = kickoff ? new Date(kickoff).getTime() : NaN;
  const completed = ev.completed === true;
  const started = completed || (!Number.isNaN(kickoffMs) && kickoffMs <= Date.now());
  let score = null;
  if (completed && Array.isArray(ev.scores) && ev.scores.length >= 2) {
    const hs = ev.scores.find((s) => s.name === home)?.score;
    const as = ev.scores.find((s) => s.name === away)?.score;
    if (hs != null && as != null) score = `${hs}:${as}`;
  }
  return {
    id: String(ev.id || `${home}-${away}-${kickoff}`),
    leagueId: league.id,
    leagueName: league.name,
    sport: league.sport || 'football',
    home,
    away,
    kickoff,
    finished: completed,
    started: Boolean(started && !completed) || completed,
    notStarted: !completed && !Number.isNaN(kickoffMs) && kickoffMs > Date.now(),
    score,
    provider: 'oddsapi',
    state: completed ? 'finished' : started ? 'live' : 'not started'
  };
}

/** Skip re-hitting Odds after a hard failure (invalid key / 429) during Highlightly cooldown. */
const oddsFailUntil = new Map();

/**
 * Real Odds API events for a Europe/Istanbul calendar day — never invents fixtures.
 */
async function getOddsApiTodayFixtures(league, apiKey, opts = {}) {
  const sportKey = oddsSportKeyForLeague(league.id);
  if (!sportKey || !apiKey) return null;
  if ((oddsFailUntil.get(sportKey) || 0) > Date.now()) return null;

  const day = resolveDay(opts);
  const cacheKey = `oddsapi-day-${sportKey}-${day}`;
  const cached = readCacheFreshOrStale(cacheKey, HIGHLIGHTLY_FRESH_MS, HIGHLIGHTLY_STALE_MS);
  if (cached?.data && Array.isArray(cached.data)) {
    const mapped = cached.data
      .map((ev) => mapOddsApiEvent(ev, league))
      .filter((m) => !m.finished && sameLocalDay(m.kickoff, day));
    return {
      ok: true,
      matches: mapped,
      source: cached.stale ? 'oddsapi-cache-stale' : 'oddsapi-cache',
      day,
      rawCount: cached.data.length
    };
  }

  // daysFrom=3 covers today + next two Istanbul calendar days when browsing Day 1/2
  let res = await oddsApiGet(`/v4/sports/${sportKey}/scores?daysFrom=3`, apiKey);
  if (!res.ok) {
    res = await oddsApiGet(
      `/v4/sports/${sportKey}/odds?regions=eu&markets=h2h&oddsFormat=decimal`,
      apiKey
    );
  }
  if (!res.ok || !Array.isArray(res.data)) {
    oddsFailUntil.set(sportKey, Date.now() + 10 * 60 * 1000);
    return null;
  }

  writeCache(cacheKey, res.data);
  const mapped = res.data
    .map((ev) => mapOddsApiEvent(ev, league))
    .filter((m) => !m.finished && sameLocalDay(m.kickoff, day));
  return {
    ok: true,
    matches: mapped,
    source: 'oddsapi',
    day,
    rawCount: res.data.length
  };
}

function highlightlyCacheKey(league, day) {
  return `highlightly-day-${league.id}-${day}`;
}

function cachedHighlightlyResult(league, day, { allowStale }) {
  const hit = readCacheFreshOrStale(
    highlightlyCacheKey(league, day),
    HIGHLIGHTLY_FRESH_MS,
    allowStale ? HIGHLIGHTLY_STALE_MS : HIGHLIGHTLY_FRESH_MS
  );
  if (!hit || !Array.isArray(hit.data)) return null;
  const matches = hit.data
    .map((m) => mapHighlightlyMatch(m, league))
    .filter((m) => !m.finished);
  return {
    ok: true,
    matches,
    source: hit.stale ? 'highlightly-cache-stale' : 'highlightly-cache',
    day,
    rawCount: hit.data.length,
    note: hit.stale ? RATE_LIMIT_STALE_NOTE : undefined
  };
}

/**
 * Fixed non-Germany path: Highlightly requires a primary filter.
 * Query by leagueName + date + timezone (Europe/Istanbul).
 * Cache + in-flight dedupe shared with live ticker; 429 → stale cache or Odds API.
 */
async function getHighlightlyToday(league, apiKey, keys = {}, opts = {}) {
  const day = resolveDay(opts);
  const dedupeKey = `${league.id}:${day}`;
  if (highlightlyInflight.has(dedupeKey)) {
    return highlightlyInflight.get(dedupeKey);
  }

  const run = (async () => {
    const fresh = cachedHighlightlyResult(league, day, { allowStale: false });
    if (fresh) return fresh;

    const coolMs = highlightlyCooldownRemainingMs();
    if (coolMs > 0) {
      const stale = cachedHighlightlyResult(league, day, { allowStale: true });
      if (stale?.matches?.length) {
        return { ...stale, note: RATE_LIMIT_STALE_NOTE, rateLimited: true, retryAfterMs: coolMs };
      }
      const oddsFallback = await getOddsApiTodayFixtures(league, keys.oddsApi, { day });
      if (oddsFallback?.ok && oddsFallback.matches?.length) {
        return {
          ...oddsFallback,
          note: RATE_LIMIT_STALE_NOTE,
          rateLimited: true,
          retryAfterMs: coolMs
        };
      }
      const openliga = await tryOpenLigaFallback(league, { day });
      if (openliga?.ok && openliga.matches?.length) {
        return {
          ...openliga,
          note:
            'Highlightly 429 — OpenLigaDB yedek fikstür / OpenLigaDB fallback fixtures',
          rateLimited: true,
          retryAfterMs: coolMs
        };
      }
      return {
        ok: false,
        rateLimited: true,
        retryAfterMs: coolMs,
        error: RATE_LIMIT_MSG,
        matches: [],
        day,
        probe: highlightlyUnlockProbeShape(league.id)
      };
    }

    const host =
      (league.sport || 'football') === 'basketball' ? 'basketball.highlightly.net' : 'soccer.highlightly.net';
    const nameCandidates = [
      league.highlightlyName || league.name,
      ...(Array.isArray(league.highlightlyNameAlts) ? league.highlightlyNameAlts : [])
    ].filter((n, i, arr) => n && arr.indexOf(n) === i);

    const paths = [];
    for (const leagueName of nameCandidates) {
      const params = new URLSearchParams({
        leagueName,
        date: day,
        timezone: 'Europe/Istanbul',
        limit: '100'
      });
      if (league.countryCode) params.set('countryCode', league.countryCode);
      paths.push(`/matches?${params.toString()}`);
      if (league.countryCode) {
        const p2 = new URLSearchParams({
          leagueName,
          date: day,
          timezone: 'Europe/Istanbul',
          limit: '100'
        });
        paths.push(`/matches?${p2.toString()}`);
      }
    }

    let lastErr = null;
    let rateLimited = false;
    let retryAfterMs = null;

    for (const p of paths) {
      const res = await highlightlyGet(host, p, apiKey);
      if (!res.ok) {
        lastErr = res.error;
        if (res.locked) {
          return {
            ok: false,
            locked: true,
            error: res.error,
            matches: [],
            day,
            probe: highlightlyUnlockProbeShape(league.id)
          };
        }
        if (res.rateLimited || res.status === 429) {
          rateLimited = true;
          retryAfterMs = res.retryAfterMs || retryAfterMs;
          noteHighlightlyRateLimit(retryAfterMs || 20000);
          // Do not spam further paths after 429
          break;
        }
        continue;
      }
      const list = normalizeHighlightlyList(res.data);
      writeCache(highlightlyCacheKey(league, day), list);
      const mapped = list
        .map((m) => mapHighlightlyMatch(m, league))
        .filter((m) => !m.finished);
      if (mapped.length) {
        return {
          ok: true,
          matches: mapped,
          source: 'highlightly',
          day,
          query: `https://${host}${p}`,
          rawCount: list.length
        };
      }
      // Successful empty day — try Odds / OpenLiga before giving up
      lastErr = NO_FIXTURES_MSG;
      continue;
    }

    if (rateLimited) {
      const stale = cachedHighlightlyResult(league, day, { allowStale: true });
      if (stale && stale.matches?.length) {
        return { ...stale, note: RATE_LIMIT_STALE_NOTE, rateLimited: true, retryAfterMs };
      }
      const oddsFallback = await getOddsApiTodayFixtures(league, keys.oddsApi, { day });
      if (oddsFallback?.ok && oddsFallback.matches?.length) {
        return {
          ...oddsFallback,
          note: RATE_LIMIT_STALE_NOTE,
          rateLimited: true,
          retryAfterMs
        };
      }
      const openliga = await tryOpenLigaFallback(league, { day });
      if (openliga?.ok && openliga.matches?.length) {
        return {
          ...openliga,
          note: RATE_LIMIT_STALE_NOTE,
          rateLimited: true,
          retryAfterMs
        };
      }
      return {
        ok: false,
        rateLimited: true,
        retryAfterMs,
        error: RATE_LIMIT_MSG,
        matches: [],
        day,
        probe: highlightlyUnlockProbeShape(league.id)
      };
    }

    const oddsFallback = await getOddsApiTodayFixtures(league, keys.oddsApi, { day });
    if (oddsFallback?.ok && oddsFallback.matches?.length) {
      return oddsFallback;
    }
    const openliga = await tryOpenLigaFallback(league, { day });
    if (openliga?.ok && openliga.matches?.length) {
      return openliga;
    }

    return {
      ok: false,
      error: lastErr || 'Highlightly fixtures unavailable',
      matches: [],
      day,
      probe: highlightlyUnlockProbeShape(league.id)
    };
  })();

  highlightlyInflight.set(dedupeKey, run);
  try {
    return await run;
  } finally {
    highlightlyInflight.delete(dedupeKey);
  }
}

function normalizeHighlightlyList(data) {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.data)) return data.data;
  if (Array.isArray(data.matches)) return data.matches;
  if (Array.isArray(data.response)) return data.response;
  if (Array.isArray(data.fixtures)) return data.fixtures;
  return [];
}

function csFilterMatch(m, filter) {
  const hay = [
    m.league?.name,
    m.serie?.name,
    m.tournament?.name,
    m.name,
    m.slug
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  switch (filter) {
    case 'major':
      return /\bmajor\b|pgl major|blast\.tv major|perfect world shanghai|copenhagen major|paris major|rio major|stockholm major|berlin major|katowice major/.test(
        hay
      );
    case 'blast':
      return /blast/.test(hay);
    case 'esl-iem':
      return /\besl\b|\biem\b|intel extreme|pro league/.test(hay);
    case 'top':
    default:
      return /major|blast|esl|iem|cct|champions|premier|katowice|cologne|dallas|pro league/.test(hay) || true;
  }
}

function mapPandascoreMatch(m, league) {
  const opponents = m.opponents || [];
  const home = opponents[0]?.opponent?.name || m.name?.split(' vs ')[0] || 'Team A';
  const away = opponents[1]?.opponent?.name || m.name?.split(' vs ')[1] || 'Team B';
  const kickoff = m.scheduled_at || m.begin_at || m.original_scheduled_at;
  const status = (m.status || '').toLowerCase();
  const finished = status === 'finished' || status === 'canceled' || status === 'cancelled' || m.forfeit === true;
  const started = status === 'running' || finished || (kickoff && new Date(kickoff).getTime() <= Date.now() && status !== 'not_started');
  return {
    id: String(m.id),
    leagueId: league.id,
    leagueName: league.name,
    sport: 'esports',
    game: 'csgo',
    home,
    away,
    kickoff,
    finished,
    started: Boolean(started),
    notStarted: status === 'not_started' || (!finished && !started),
    score: m.results ? m.results.map((r) => r.score).join(':') : null,
    provider: 'pandascore',
    tournament: m.tournament?.name || m.league?.name || null,
    state: status
  };
}

async function getPandascoreToday(league, apiKey, opts = {}) {
  if (!apiKey) {
    return {
      ok: false,
      locked: true,
      error: 'Locked: add PandaScore token in Setup for CS.',
      matches: []
    };
  }
  const day = resolveDay(opts);
  const res = await pandascoreGet('/csgo/matches/upcoming?per_page=100&sort=begin_at', apiKey);
  if (!res.ok) {
    return { ok: false, locked: res.locked, error: res.error, matches: [], day };
  }
  const list = Array.isArray(res.data) ? res.data : [];
  let matches = list
    .filter((m) => csFilterMatch(m, league.filter || 'top'))
    .map((m) => mapPandascoreMatch(m, league))
    .filter((m) => !m.finished);

  // Prefer selected Istanbul calendar day; Day 0 may keep upcoming majors if empty
  const dayOnly = matches.filter((m) => sameLocalDay(m.kickoff, day));
  if (dayOnly.length) {
    matches = dayOnly;
  } else if (day !== todayIso()) {
    matches = [];
  }

  // Also pull running so "unfinished" includes live (cart still rejects started)
  if (day === todayIso()) {
    const running = await pandascoreGet('/csgo/matches/running?per_page=50', apiKey);
    if (running.ok && Array.isArray(running.data)) {
      const live = running.data
        .filter((m) => csFilterMatch(m, league.filter || 'top'))
        .map((m) => mapPandascoreMatch(m, league));
      const ids = new Set(matches.map((x) => x.id));
      for (const m of live) {
        if (!ids.has(m.id)) matches.push(m);
      }
    }
  }

  return { ok: true, matches, source: 'pandascore', day };
}

function nhlTeamName(team) {
  if (!team) return 'Team';
  const place = team.placeName?.default || team.placeName || '';
  const common = team.commonName?.default || team.commonName || team.teamCommonName?.default || '';
  const full = team.teamName?.default || team.name?.default || '';
  if (full) return full;
  return [place, common].filter(Boolean).join(' ').trim() || team.abbrev || 'Team';
}

function nhlFinished(state) {
  const s = String(state || '').toUpperCase();
  return s === 'OFF' || s === 'FINAL' || s === 'OFFICIAL';
}

function nhlLive(state) {
  const s = String(state || '').toUpperCase();
  return s === 'LIVE' || s === 'CRIT' || s === 'OVERTIME' || s === 'OFF_CRITICAL';
}

function mapNhlGame(g, league) {
  const home = nhlTeamName(g.homeTeam);
  const away = nhlTeamName(g.awayTeam);
  const kickoff = g.startTimeUTC || g.gameDate;
  const state = g.gameState || '';
  const finished = nhlFinished(state);
  const live = nhlLive(state);
  const kickoffMs = kickoff ? new Date(kickoff).getTime() : NaN;
  const started =
    finished || live || (!Number.isNaN(kickoffMs) && kickoffMs <= Date.now() && !['FUT', 'PRE', 'SCHED'].includes(String(state).toUpperCase()));
  let score = null;
  if (finished || live) {
    const hs = g.homeTeam?.score;
    const as = g.awayTeam?.score;
    if (hs != null && as != null) score = `${hs}:${as}`;
  }
  return {
    id: String(g.id),
    leagueId: league.id,
    leagueName: league.name,
    sport: 'hockey',
    home,
    away,
    homeId: g.homeTeam?.id,
    awayId: g.awayTeam?.id,
    homeAbbrev: g.homeTeam?.abbrev || g.homeTeam?.teamAbbrev?.default,
    awayAbbrev: g.awayTeam?.abbrev || g.awayTeam?.teamAbbrev?.default,
    kickoff,
    finished,
    started: Boolean(started),
    notStarted: !finished && !live && (['FUT', 'PRE', 'SCHED'].includes(String(state).toUpperCase()) || kickoffMs > Date.now()),
    score,
    provider: 'nhlapi',
    state: String(state).toLowerCase(),
    venue: g.venue?.default || null
  };
}

function gamesFromNhlSchedule(data, day) {
  const week = Array.isArray(data?.gameWeek) ? data.gameWeek : [];
  const dayBlock = week.find((d) => d.date === day) || week[0];
  return Array.isArray(dayBlock?.games) ? dayBlock.games : Array.isArray(data?.games) ? data.games : [];
}

async function getNhlToday(league, opts = {}) {
  const day = resolveDay(opts);
  const res = await nhlGet(`schedule/${day}`, {
    cacheKey: `nhl-schedule-${day}`,
    maxAgeMs: 10 * 60 * 1000
  });
  if (!res.ok) {
    // Fallback scoreboard for the day
    const score = await nhlGet(`score/${day}`, {
      cacheKey: `nhl-score-${day}`,
      maxAgeMs: 5 * 60 * 1000
    });
    if (!score.ok) return { ok: false, error: res.error || score.error, matches: [], day };
    const list = Array.isArray(score.data?.games) ? score.data.games : [];
    const matches = list.map((g) => mapNhlGame(g, league)).filter((m) => !m.finished);
    return { ok: true, matches, source: 'nhlapi-score', day };
  }
  const games = gamesFromNhlSchedule(res.data, day);
  let matches = games.map((g) => mapNhlGame(g, league)).filter((m) => !m.finished);
  const todayOnly = matches.filter((m) => sameLocalDay(m.kickoff, day) || String(m.kickoff || '').startsWith(day));
  // NHL dates are Eastern; also keep all games listed on this schedule day
  if (todayOnly.length) matches = todayOnly;
  else matches = games.map((g) => mapNhlGame(g, league)).filter((m) => !m.finished);

  return {
    ok: true,
    matches,
    source: res.cached ? 'nhlapi-cache' : 'nhlapi',
    day
  };
}

async function getNhlUpcoming(league, withinMs) {
  const now = Date.now();
  const until = now + withinMs;
  const day = todayIso();
  const res = await nhlGet(`schedule/${day}`, {
    cacheKey: `nhl-schedule-${day}`,
    maxAgeMs: 10 * 60 * 1000
  });
  if (!res.ok) return { ok: false, error: res.error, matches: [] };
  const week = Array.isArray(res.data?.gameWeek) ? res.data.gameWeek : [];
  const all = [];
  for (const block of week) {
    for (const g of block.games || []) all.push(g);
  }
  const matches = all
    .map((g) => mapNhlGame(g, league))
    .filter((m) => {
      if (m.finished || matchHasStarted(m)) return false;
      if (!m.kickoff) return false;
      const t = new Date(m.kickoff).getTime();
      return !Number.isNaN(t) && t > now && t <= until;
    });
  return { ok: true, matches, source: 'nhlapi-upcoming', day };
}

async function tryOpenLigaFallback(league, opts = {}) {
  const shortcut = league.openligaFallback || (league.provider === 'openligadb' ? league.shortcut : null);
  if (!shortcut) return null;
  return getOpenLigaToday({ ...league, shortcut }, opts);
}

/**
 * Multi-source football fixtures for Highlightly-catalog leagues.
 * Prefer Highlightly → Odds API → OpenLigaDB fallback → stale cache.
 * Never invents fixtures; distinguishes missing key / rate limit / empty day.
 */
async function getMultiSourceFootballToday(league, keys, dayOpts) {
  const day = dayOpts.day || resolveDay(dayOpts);

  if (keys.highlightly) {
    const hl = await getHighlightlyToday(league, keys.highlightly, keys, dayOpts);
    if (hl?.ok && hl.matches?.length) return hl;
    if (hl?.ok && !hl.matches?.length) {
      /* empty day from HL — keep trying other real sources */
    } else if (hl && !hl.ok && hl.rateLimited && hl.matches?.length) {
      return hl;
    } else if (hl && !hl.ok && !hl.rateLimited && hl.locked) {
      /* treat as missing/invalid HL and continue */
    } else if (hl?.ok === false && hl.rateLimited && !(hl.matches || []).length) {
      // Already tried Odds/OpenLiga inside getHighlightlyToday; surface clear error
      const odds = await getOddsApiTodayFixtures(league, keys.oddsApi, { day });
      if (odds?.ok && odds.matches?.length) {
        return { ...odds, rateLimited: true, note: RATE_LIMIT_STALE_NOTE };
      }
      const ol = await tryOpenLigaFallback(league, { day });
      if (ol?.ok && ol.matches?.length) {
        return { ...ol, rateLimited: true, note: RATE_LIMIT_STALE_NOTE };
      }
      return hl;
    } else if (hl?.ok === false && (hl.matches || []).length) {
      return hl;
    }
  }

  const odds = await getOddsApiTodayFixtures(league, keys.oddsApi, { day });
  if (odds?.ok && odds.matches?.length) return odds;

  const openliga = await tryOpenLigaFallback(league, { day });
  if (openliga?.ok && openliga.matches?.length) return openliga;

  const stale = cachedHighlightlyResult(league, day, { allowStale: true });
  if (stale?.matches?.length) {
    return { ...stale, note: RATE_LIMIT_STALE_NOTE };
  }

  if (!keys.highlightly && !keys.oddsApi && !league.openligaFallback) {
    return {
      ok: false,
      locked: true,
      error: MISSING_HIGHLIGHTLY_MSG,
      matches: [],
      day,
      probe: highlightlyUnlockProbeShape(league.id)
    };
  }

  if (!keys.highlightly && keys.oddsApi && !oddsSportKeyForLeague(league.id) && !league.openligaFallback) {
    return {
      ok: false,
      locked: true,
      error: MISSING_HIGHLIGHTLY_MSG,
      matches: [],
      day,
      probe: highlightlyUnlockProbeShape(league.id)
    };
  }

  const bits = [];
  if (!keys.highlightly) bits.push(MISSING_HIGHLIGHTLY_MSG);
  if (oddsSportKeyForLeague(league.id) && !keys.oddsApi) bits.push(MISSING_ODDS_MSG);
  if (keys.oddsApi && oddsSportKeyForLeague(league.id) && !(odds?.ok && odds.matches?.length)) {
    bits.push(MISSING_ODDS_MSG);
  }
  bits.push(NO_FIXTURES_MSG);

  return {
    ok: false,
    error: bits.join(' '),
    matches: [],
    day,
    locked: !keys.highlightly && !league.openligaFallback && !oddsSportKeyForLeague(league.id),
    probe: highlightlyUnlockProbeShape(league.id)
  };
}

async function getTodayMatches(leagueId, keys, opts = {}) {
  const found = findLeague(leagueId);
  if (!found) return { ok: false, error: 'Unknown league', matches: [] };
  const { league } = found;
  const dayOpts = { day: resolveDay(opts), dayOffset: opts.dayOffset };

  if (league.provider === 'openligadb' && (league.shortcut || league.openligaFallback)) {
    return getOpenLigaToday(league, dayOpts);
  }

  if (league.provider === 'nhlapi') {
    return getNhlToday(league, dayOpts);
  }

  if (league.provider === 'pandascore') {
    return getPandascoreToday(league, keys.pandascore, dayOpts);
  }

  // Highlightly-catalog leagues (incl. UCL): multi-source, never hard-lock if Odds/OpenLiga works
  return getMultiSourceFootballToday(league, keys || {}, dayOpts);
}

function matchHasStarted(match) {
  if (!match) return true;
  if (match.finished || match.started) return true;
  if (match.notStarted === false) return true;
  if (!match.kickoff) return false;
  const t = new Date(match.kickoff).getTime();
  if (Number.isNaN(t)) return false;
  return t <= Date.now();
}

/**
 * Next not-started fixtures within a horizon (default 48h).
 * Used by Suggested when “today” only has already-started leftovers.
 */
async function getUpcomingNotStarted(leagueId, keys, { withinMs = 48 * 60 * 60 * 1000 } = {}) {
  const found = findLeague(leagueId);
  if (!found) return { ok: false, error: 'Unknown league', matches: [] };
  const { league } = found;
  const now = Date.now();
  const until = now + withinMs;

  const keepUpcoming = (list) =>
    (list || []).filter((m) => {
      if (m.finished || matchHasStarted(m)) return false;
      if (!m.kickoff) return false;
      const t = new Date(m.kickoff).getTime();
      if (Number.isNaN(t)) return false;
      return t > now && t <= until;
    });

  if (league.provider === 'openligadb' && league.shortcut) {
    const season = seasonYearForOpenLiga();
    const seasonRes = await openLigaGet(`getmatchdata/${league.shortcut}/${season}`, {
      cacheKey: `oldb-season-${league.shortcut}-${season}`,
      maxAgeMs: 6 * 60 * 60 * 1000
    });
    if (!seasonRes.ok) return { ok: false, error: seasonRes.error, matches: [] };
    const mapped = (Array.isArray(seasonRes.data) ? seasonRes.data : []).map((m) =>
      mapOpenLigaMatch(m, league)
    );
    return {
      ok: true,
      matches: keepUpcoming(mapped),
      source: seasonRes.cached ? 'openligadb-cache-upcoming' : 'openligadb-upcoming',
      season
    };
  }

  if (league.provider === 'nhlapi') {
    return getNhlUpcoming(league, withinMs);
  }

  // For keyed providers, reuse today/upcoming endpoints and keep not-started in window.
  const today = await getTodayMatches(leagueId, keys);
  if (!today.ok) return today;
  return {
    ok: true,
    matches: keepUpcoming(today.matches),
    source: `${today.source || league.provider}-upcoming`
  };
}

module.exports = {
  getTodayMatches,
  getUpcomingNotStarted,
  getOpenLigaToday,
  getHighlightlyToday,
  getOddsApiTodayFixtures,
  getPandascoreToday,
  getNhlToday,
  getNhlUpcoming,
  matchHasStarted,
  highlightlyUnlockProbeShape,
  nhlTeamName,
  mapNhlGame,
  oddsSportKeyForLeague,
  resolveDay,
  sameLocalDay
};
