const { findLeague } = require('../data/catalog');
const { openLigaGet, highlightlyGet, todayIso, seasonYearForOpenLiga } = require('./providers');

function isFinishedOpenLiga(match) {
  if (match.matchIsFinished === true) return true;
  const results = match.matchResults || [];
  return results.some((r) => r.resultTypeID === 2 || r.resultName === 'Endergebnis');
}

function mapOpenLigaMatch(m, league) {
  const kickoff = m.matchDateTimeUTC || m.matchDateTime;
  const finished = isFinishedOpenLiga(m);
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
    score:
      finished && (m.matchResults || []).length
        ? (() => {
            const end = (m.matchResults || []).find((r) => r.resultTypeID === 2) || m.matchResults[m.matchResults.length - 1];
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
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}` === dayIso;
}

async function getOpenLigaToday(league) {
  const season = seasonYearForOpenLiga();
  const shortcut = league.shortcut;
  // Cache full season — large download (esp. PL community)
  const seasonRes = await openLigaGet(`getmatchdata/${shortcut}/${season}`, {
    cacheKey: `oldb-season-${shortcut}-${season}`,
    maxAgeMs: 6 * 60 * 60 * 1000
  });
  if (!seasonRes.ok) {
    // Fallback: current matchday endpoint without season
    const cur = await openLigaGet(`getmatchdata/${shortcut}`, {
      cacheKey: `oldb-current-${shortcut}`,
      maxAgeMs: 15 * 60 * 1000
    });
    if (!cur.ok) return { ok: false, error: seasonRes.error || cur.error, matches: [] };
    const day = todayIso();
    const matches = (Array.isArray(cur.data) ? cur.data : [])
      .map((m) => mapOpenLigaMatch(m, league))
      .filter((m) => !m.finished && sameLocalDay(m.kickoff, day));
    return { ok: true, matches, source: 'openligadb-current', note: seasonRes.error };
  }

  const day = todayIso();
  let matches = (Array.isArray(seasonRes.data) ? seasonRes.data : [])
    .map((m) => mapOpenLigaMatch(m, league))
    .filter((m) => !m.finished && sameLocalDay(m.kickoff, day));

  // If nothing today, also try "current" matchday unfinished (timezone edge cases)
  if (matches.length === 0) {
    const cur = await openLigaGet(`getmatchdata/${shortcut}`, {
      cacheKey: `oldb-current-${shortcut}`,
      maxAgeMs: 10 * 60 * 1000
    });
    if (cur.ok) {
      matches = (Array.isArray(cur.data) ? cur.data : [])
        .map((m) => mapOpenLigaMatch(m, league))
        .filter((m) => !m.finished);
      // Prefer today's; if current matchday has future fixtures, keep all unfinished from current MD
      const todayOnly = matches.filter((m) => sameLocalDay(m.kickoff, day));
      if (todayOnly.length) matches = todayOnly;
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

function mapHighlightlyMatch(m, league) {
  const home = m.homeTeam?.name || m.home?.name || m.teams?.home?.name || m.home_team || 'Home';
  const away = m.awayTeam?.name || m.away?.name || m.teams?.away?.name || m.away_team || 'Away';
  const kickoff = m.date || m.startTime || m.kickoff || m.utcDate || m.fixture?.date;
  const status = (m.status || m.state || m.fixture?.status?.short || '').toString().toLowerCase();
  const finished = ['ft', 'finished', 'aet', 'pen', 'cancelled', 'canceled', 'postponed', 'wo'].some((s) =>
    status.includes(s)
  );
  return {
    id: String(m.id || m.matchId || m.fixture?.id || `${home}-${away}-${kickoff}`),
    leagueId: league.id,
    leagueName: league.name,
    sport: league.sport || 'football',
    home,
    away,
    kickoff,
    finished,
    score: null,
    provider: 'highlightly'
  };
}

async function getHighlightlyToday(league, apiKey) {
  const day = todayIso();
  const host = (league.sport || 'football') === 'basketball' ? 'basketball.highlightly.net' : 'soccer.highlightly.net';
  const paths = [
    `/matches?date=${day}`,
    `/fixtures?date=${day}`
  ];
  let lastErr = null;
  for (const p of paths) {
    const res = await highlightlyGet(host, p, apiKey);
    if (!res.ok) {
      lastErr = res.error;
      continue;
    }
    const list = normalizeHighlightlyList(res.data);
    const filtered = list
      .filter((m) => matchBelongsToLeague(m, league))
      .map((m) => mapHighlightlyMatch(m, league))
      .filter((m) => !m.finished);
    return { ok: true, matches: filtered, source: 'highlightly', day };
  }
  return { ok: false, error: lastErr || 'Highlightly fixtures unavailable', matches: [] };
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

function matchBelongsToLeague(m, league) {
  const hay = JSON.stringify(m).toLowerCase();
  const needles = [
    league.name.toLowerCase(),
    (league.highlightlyId || '').replace(/-/g, ' '),
    league.highlightlyId
  ].filter(Boolean);
  // NBA conference filters: keep all NBA when id starts with nba
  if (league.id === 'nba' || league.id === 'nba-east' || league.id === 'nba-west') {
    return hay.includes('nba') || true;
  }
  return needles.some((n) => n && hay.includes(String(n).toLowerCase()));
}

async function getTodayMatches(leagueId, keys) {
  const found = findLeague(leagueId);
  if (!found) return { ok: false, error: 'Unknown league', matches: [] };
  const { league } = found;

  if (league.provider === 'openligadb' && league.shortcut) {
    return getOpenLigaToday(league);
  }

  if (!keys.highlightly) {
    return {
      ok: false,
      locked: true,
      error: 'Locked: add Highlightly key in Setup for this league.',
      matches: []
    };
  }

  return getHighlightlyToday(league, keys.highlightly);
}

module.exports = { getTodayMatches, getOpenLigaToday };
