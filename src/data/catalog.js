/** League catalog — German football + NHL key-free; others need Highlightly; CS needs PandaScore. */

const { t } = require('../i18n/messages');

const FOOTBALL_COUNTRIES = [
  {
    id: 'germany',
    name: 'Germany',
    nameTr: 'Almanya',
    sport: 'football',
    keyFree: true,
    leagues: [
      { id: 'bl1', name: '1. Bundesliga', provider: 'openligadb', shortcut: 'bl1', country: 'germany' },
      { id: 'bl2', name: '2. Bundesliga', provider: 'openligadb', shortcut: 'bl2', country: 'germany' },
      { id: 'bl3', name: '3. Liga', provider: 'openligadb', shortcut: 'bl3', country: 'germany' }
    ]
  },
  {
    id: 'europe-football',
    name: 'Europe',
    nameTr: 'Avrupa',
    sport: 'football',
    /** OpenLigaDB `ucl` is key-free; Highlightly / Odds still preferred when available. */
    keyFree: true,
    bigEvent: true,
    leagues: [
      {
        id: 'uefa-ucl',
        name: 'UEFA Champions League',
        nameTr: 'Şampiyonlar Ligi',
        provider: 'highlightly',
        highlightlyId: 'champions-league',
        highlightlyName: 'UEFA Champions League',
        highlightlyNameAlts: ['Champions League', 'UEFA Champions League'],
        openligaFallback: 'ucl',
        country: 'europe-football',
        stageNote: 'group-or-league-phase'
      }
    ]
  },
  {
    id: 'england',
    name: 'England',
    nameTr: 'İngiltere',
    sport: 'football',
    keyFree: false,
    leagues: [
      {
        id: 'eng-pl',
        name: 'Premier League',
        nameTr: 'Premier League',
        provider: 'highlightly',
        highlightlyId: 'premier-league',
        highlightlyName: 'Premier League',
        country: 'england',
        openligaFallback: 'pl'
      },
      {
        id: 'eng-championship',
        name: 'EFL Championship',
        nameTr: 'Championship (EFL)',
        provider: 'highlightly',
        highlightlyId: 'championship',
        highlightlyName: 'Championship',
        highlightlyNameAlts: ['Championship', 'EFL Championship'],
        country: 'england'
      },
      {
        id: 'eng-league1',
        name: 'League One',
        nameTr: 'League One',
        provider: 'highlightly',
        highlightlyId: 'league-one',
        highlightlyName: 'League One',
        country: 'england'
      }
    ]
  },
  {
    id: 'spain',
    name: 'Spain',
    nameTr: 'İspanya',
    sport: 'football',
    keyFree: false,
    leagues: [
      {
        id: 'esp-laliga',
        name: 'La Liga',
        provider: 'highlightly',
        highlightlyId: 'la-liga',
        highlightlyName: 'La Liga',
        country: 'spain'
      },
      {
        id: 'esp-segunda',
        name: 'La Liga 2',
        provider: 'highlightly',
        highlightlyId: 'la-liga-2',
        highlightlyName: 'La Liga 2',
        country: 'spain'
      },
      {
        id: 'esp-copa',
        name: 'Copa del Rey',
        provider: 'highlightly',
        highlightlyId: 'copa-del-rey',
        highlightlyName: 'Copa Del Rey',
        country: 'spain'
      }
    ]
  },
  {
    id: 'france',
    name: 'France',
    nameTr: 'Fransa',
    sport: 'football',
    keyFree: false,
    leagues: [
      {
        id: 'fra-ligue1',
        name: 'Ligue 1',
        provider: 'highlightly',
        highlightlyId: 'ligue-1',
        highlightlyName: 'Ligue 1',
        country: 'france'
      },
      {
        id: 'fra-ligue2',
        name: 'Ligue 2',
        provider: 'highlightly',
        highlightlyId: 'ligue-2',
        highlightlyName: 'Ligue 2',
        country: 'france'
      },
      {
        id: 'fra-coupe',
        name: 'Coupe de France',
        provider: 'highlightly',
        highlightlyId: 'coupe-de-france',
        highlightlyName: 'Coupe de France',
        country: 'france'
      }
    ]
  },
  {
    id: 'brazil',
    name: 'Brazil',
    nameTr: 'Brezilya',
    sport: 'football',
    keyFree: false,
    leagues: [
      {
        id: 'bra-seriea',
        name: 'Brasileirão Série A',
        provider: 'highlightly',
        highlightlyId: 'serie-a-brazil',
        highlightlyName: 'Serie A',
        countryCode: 'BR',
        country: 'brazil'
      },
      {
        id: 'bra-serieb',
        name: 'Série B',
        provider: 'highlightly',
        highlightlyId: 'serie-b-brazil',
        highlightlyName: 'Serie B',
        countryCode: 'BR',
        country: 'brazil'
      },
      {
        id: 'bra-copa',
        name: 'Copa do Brasil',
        provider: 'highlightly',
        highlightlyId: 'copa-do-brasil',
        highlightlyName: 'Copa Do Brasil',
        country: 'brazil'
      }
    ]
  },
  {
    id: 'turkey',
    name: 'Turkey',
    nameTr: 'Türkiye',
    sport: 'football',
    keyFree: false,
    leagues: [
      {
        id: 'tur-superlig',
        name: 'Süper Lig',
        provider: 'highlightly',
        highlightlyId: 'super-lig',
        highlightlyName: 'Süper Lig',
        country: 'turkey'
      },
      {
        id: 'tur-1lig',
        name: '1. Lig',
        provider: 'highlightly',
        highlightlyId: '1-lig',
        highlightlyName: '1. Lig',
        country: 'turkey'
      },
      {
        id: 'tur-cup',
        name: 'Türkiye Kupası',
        provider: 'highlightly',
        highlightlyId: 'turkish-cup',
        highlightlyName: 'Cup',
        countryCode: 'TR',
        country: 'turkey'
      }
    ]
  }
];

const BASKETBALL_COUNTRIES = [
  {
    id: 'usa',
    name: 'USA (NBA)',
    nameTr: 'ABD (NBA)',
    sport: 'basketball',
    keyFree: false,
    leagues: [
      {
        id: 'nba',
        name: 'NBA',
        provider: 'highlightly',
        highlightlyId: 'nba',
        highlightlyName: 'NBA',
        sport: 'basketball',
        country: 'usa'
      },
      {
        id: 'nba-east',
        name: 'NBA Eastern Conference',
        provider: 'highlightly',
        highlightlyId: 'nba',
        highlightlyName: 'NBA',
        sport: 'basketball',
        country: 'usa'
      },
      {
        id: 'nba-west',
        name: 'NBA Western Conference',
        provider: 'highlightly',
        highlightlyId: 'nba',
        highlightlyName: 'NBA',
        sport: 'basketball',
        country: 'usa'
      }
    ]
  },
  {
    id: 'europe-bb',
    name: 'Europe',
    nameTr: 'Avrupa',
    sport: 'basketball',
    keyFree: false,
    leagues: [
      {
        id: 'euroleague',
        name: 'EuroLeague',
        provider: 'highlightly',
        highlightlyId: 'euroleague',
        highlightlyName: 'Euroleague',
        sport: 'basketball',
        country: 'europe'
      },
      {
        id: 'eurocup',
        name: 'EuroCup',
        provider: 'highlightly',
        highlightlyId: 'eurocup',
        highlightlyName: 'EuroCup',
        sport: 'basketball',
        country: 'europe'
      },
      {
        id: 'bbl',
        name: 'German BBL',
        provider: 'highlightly',
        highlightlyId: 'bbl',
        highlightlyName: 'BBL',
        sport: 'basketball',
        country: 'europe'
      }
    ]
  }
];

/**
 * Ice hockey — NHL via free keyless api-web.nhle.com (reachable from Turkey).
 * Other leagues omitted unless a free keyed source covers them cleanly.
 */
const HOCKEY_REGIONS = [
  {
    id: 'usa-canada',
    name: 'NHL',
    nameTr: 'NHL',
    sport: 'hockey',
    keyFree: true,
    leagues: [
      {
        id: 'nhl',
        name: 'NHL',
        nameTr: 'NHL',
        provider: 'nhlapi',
        sport: 'hockey',
        country: 'usa-canada'
      }
    ]
  }
];

/** Counter-Strike majors / top-tier — PandaScore free fixtures plan. */
const ESPORTS_REGIONS = [
  {
    id: 'cs2',
    name: 'Counter-Strike',
    nameTr: 'Counter-Strike',
    sport: 'esports',
    keyFree: false,
    needsPandascore: true,
    leagues: [
      {
        id: 'cs-majors',
        name: 'CS Majors',
        nameTr: 'CS Majörleri',
        provider: 'pandascore',
        sport: 'esports',
        game: 'csgo',
        filter: 'major',
        country: 'cs2'
      },
      {
        id: 'cs-blast',
        name: 'BLAST Premier',
        provider: 'pandascore',
        sport: 'esports',
        game: 'csgo',
        filter: 'blast',
        country: 'cs2'
      },
      {
        id: 'cs-esl',
        name: 'ESL Pro League / IEM',
        provider: 'pandascore',
        sport: 'esports',
        game: 'csgo',
        filter: 'esl-iem',
        country: 'cs2'
      },
      {
        id: 'cs-top',
        name: 'Top-tier today',
        nameTr: 'Bugünün üst düzeyleri',
        provider: 'pandascore',
        sport: 'esports',
        game: 'csgo',
        filter: 'top',
        country: 'cs2'
      }
    ]
  }
];

function localizeCountryName(c, locale) {
  if (locale === 'tr' && c.nameTr) return c.nameTr;
  return c.name;
}

function localizeLeagueName(l, locale) {
  if (locale === 'tr' && l.nameTr) return l.nameTr;
  return l.name;
}

/** Leagues that The Odds API can list without Highlightly. */
const ODDS_UNLOCK_LEAGUE_IDS = new Set([
  'uefa-ucl',
  'eng-pl',
  'eng-championship',
  'esp-laliga',
  'fra-ligue1',
  'tur-superlig',
  'nba',
  'nba-east',
  'nba-west'
]);

function countryUnlocksWithOdds(country) {
  return (country.leagues || []).some(
    (l) => ODDS_UNLOCK_LEAGUE_IDS.has(l.id) || Boolean(l.openligaFallback)
  );
}

function decorateCountries(countries, { hasHighlightly, hasOddsApi, hasPandascore, locale }) {
  return countries.map((c) => {
    const needsPanda = Boolean(c.needsPandascore);
    const oddsCanUnlock = Boolean(hasOddsApi && countryUnlocksWithOdds(c));
    const unlocked = Boolean(
      c.keyFree || (needsPanda ? hasPandascore : hasHighlightly || oddsCanUnlock)
    );
    const lockReason = unlocked
      ? null
      : needsPanda
        ? t(locale, 'lockNeedsPandascore')
        : t(locale, 'lockNeedsHighlightly');
    const lockReasonShort = unlocked
      ? null
      : needsPanda
        ? t(locale, 'lockNeedsPandascoreShort')
        : t(locale, 'lockNeedsHighlightlyShort');
    return {
      id: c.id,
      name: localizeCountryName(c, locale),
      sport: c.sport,
      keyFree: c.keyFree,
      needsPandascore: needsPanda,
      unlocked,
      lockReason,
      lockReasonShort,
      bigEvent: Boolean(c.bigEvent),
      leagues: c.leagues.map((l) => {
        const leagueOddsUnlock = Boolean(
          hasOddsApi && (ODDS_UNLOCK_LEAGUE_IDS.has(l.id) || l.openligaFallback)
        );
        const leagueUnlocked = Boolean(
          c.keyFree ||
            (needsPanda ? hasPandascore : hasHighlightly || leagueOddsUnlock)
        );
        return {
          id: l.id,
          name: localizeLeagueName(l, locale),
          provider: l.provider,
          shortcut: l.shortcut || null,
          highlightlyId: l.highlightlyId || null,
          highlightlyName: l.highlightlyName || l.name,
          highlightlyNameAlts: Array.isArray(l.highlightlyNameAlts) ? l.highlightlyNameAlts : [],
          countryCode: l.countryCode || null,
          openligaFallback: l.openligaFallback || null,
          sport: l.sport || c.sport,
          game: l.game || null,
          filter: l.filter || null,
          country: l.country || c.id,
          unlocked: leagueUnlocked,
          lockReason: leagueUnlocked ? null : lockReasonShort
        };
      })
    };
  });
}

function getCatalog({ hasHighlightly, hasOddsApi, hasPandascore, locale = 'tr' }) {
  const loc = locale === 'en' ? 'en' : 'tr';
  return {
    sports: [
      {
        id: 'football',
        name: loc === 'tr' ? 'Futbol' : 'Football',
        countries: decorateCountries(FOOTBALL_COUNTRIES, {
          hasHighlightly,
          hasOddsApi,
          hasPandascore,
          locale: loc
        })
      },
      {
        id: 'basketball',
        name: loc === 'tr' ? 'Basketbol' : 'Basketball',
        countries: decorateCountries(BASKETBALL_COUNTRIES, {
          hasHighlightly,
          hasOddsApi,
          hasPandascore,
          locale: loc
        })
      },
      {
        id: 'hockey',
        name: loc === 'tr' ? 'Buz Hokeyi' : 'Ice Hockey',
        countries: decorateCountries(HOCKEY_REGIONS, {
          hasHighlightly,
          hasOddsApi,
          hasPandascore,
          locale: loc
        })
      },
      {
        id: 'esports',
        name: 'Esports',
        countries: decorateCountries(ESPORTS_REGIONS, {
          hasHighlightly,
          hasOddsApi,
          hasPandascore,
          locale: loc
        })
      }
    ],
    capabilities: {
      hasHighlightly: Boolean(hasHighlightly),
      hasOddsApi: Boolean(hasOddsApi),
      hasPandascore: Boolean(hasPandascore),
      openLigaDb: true,
      nhlApi: true,
      injuries: false,
      injuriesNote: t(loc, 'injuriesNote')
    },
    signupLinks: {
      highlightly: 'https://highlightly.net/',
      oddsApi: 'https://the-odds-api.com/',
      pandascore: 'https://pandascore.co/',
      nhl: 'https://api-web.nhle.com/v1/schedule/now'
    },
    unlockPath: {
      title: t(loc, 'unlockPathTitle'),
      body: t(loc, 'unlockPathBody')
    }
  };
}

function findLeague(leagueId) {
  const catalog = getCatalog({
    hasHighlightly: true,
    hasOddsApi: true,
    hasPandascore: true,
    locale: 'en'
  });
  for (const sport of catalog.sports) {
    for (const country of sport.countries) {
      const league = country.leagues.find((l) => l.id === leagueId);
      if (league) return { league, country, sport: sport.id };
    }
  }
  // Fall back to raw definitions (for analysis when locale-decorated names differ)
  const all = [...FOOTBALL_COUNTRIES, ...BASKETBALL_COUNTRIES, ...HOCKEY_REGIONS, ...ESPORTS_REGIONS];
  for (const c of all) {
    const league = c.leagues.find((l) => l.id === leagueId);
    if (league) {
      return {
        league: {
          ...league,
          sport: league.sport || c.sport,
          highlightlyName: league.highlightlyName || league.name,
          country: league.country || c.id
        },
        country: c,
        sport: c.sport
      };
    }
  }
  return null;
}

/** Dry-test description of Highlightly unlock call (no live invention). */
function highlightlyUnlockProbeShape(leagueId = 'eng-pl') {
  const found = findLeague(leagueId);
  const league = found?.league;
  const day = new Date();
  const y = day.getFullYear();
  const m = String(day.getMonth() + 1).padStart(2, '0');
  const d = String(day.getDate()).padStart(2, '0');
  const date = `${y}-${m}-${d}`;
  const host =
    (league?.sport || 'football') === 'basketball' ? 'basketball.highlightly.net' : 'soccer.highlightly.net';
  const leagueName = encodeURIComponent(league?.highlightlyName || league?.name || 'Premier League');
  const path = `/matches?leagueName=${leagueName}&date=${date}&timezone=${encodeURIComponent('Europe/Istanbul')}&limit=100`;
  return {
    ok: true,
    lockedWithoutKey: true,
    method: 'GET',
    url: `https://${host}${path}`,
    headers: { 'x-rapidapi-key': '<HIGHLIGHTLY_KEY>' },
    notes:
      'Primary filters: leagueName + date (+ timezone). Without a key the provider returns locked; German OpenLigaDB stays key-free.'
  };
}

module.exports = {
  getCatalog,
  findLeague,
  highlightlyUnlockProbeShape,
  FOOTBALL_COUNTRIES,
  BASKETBALL_COUNTRIES,
  HOCKEY_REGIONS,
  ESPORTS_REGIONS
};
