/** League catalog — top 3 per country; German leagues work key-free via OpenLigaDB. */

const FOOTBALL_COUNTRIES = [
  {
    id: 'germany',
    name: 'Germany',
    sport: 'football',
    keyFree: true,
    leagues: [
      { id: 'bl1', name: '1. Bundesliga', provider: 'openligadb', shortcut: 'bl1', country: 'germany' },
      { id: 'bl2', name: '2. Bundesliga', provider: 'openligadb', shortcut: 'bl2', country: 'germany' },
      { id: 'bl3', name: '3. Liga', provider: 'openligadb', shortcut: 'bl3', country: 'germany' }
    ]
  },
  {
    id: 'england',
    name: 'England',
    sport: 'football',
    keyFree: false,
    leagues: [
      { id: 'eng-pl', name: 'Premier League', provider: 'highlightly', highlightlyId: 'premier-league', country: 'england', openligaFallback: 'pl' },
      { id: 'eng-championship', name: 'Championship', provider: 'highlightly', highlightlyId: 'championship', country: 'england' },
      { id: 'eng-league1', name: 'League One', provider: 'highlightly', highlightlyId: 'league-one', country: 'england' }
    ]
  },
  {
    id: 'spain',
    name: 'Spain',
    sport: 'football',
    keyFree: false,
    leagues: [
      { id: 'esp-laliga', name: 'La Liga', provider: 'highlightly', highlightlyId: 'la-liga', country: 'spain' },
      { id: 'esp-segunda', name: 'La Liga 2', provider: 'highlightly', highlightlyId: 'la-liga-2', country: 'spain' },
      { id: 'esp-copa', name: 'Copa del Rey', provider: 'highlightly', highlightlyId: 'copa-del-rey', country: 'spain' }
    ]
  },
  {
    id: 'france',
    name: 'France',
    sport: 'football',
    keyFree: false,
    leagues: [
      { id: 'fra-ligue1', name: 'Ligue 1', provider: 'highlightly', highlightlyId: 'ligue-1', country: 'france' },
      { id: 'fra-ligue2', name: 'Ligue 2', provider: 'highlightly', highlightlyId: 'ligue-2', country: 'france' },
      { id: 'fra-coupe', name: 'Coupe de France', provider: 'highlightly', highlightlyId: 'coupe-de-france', country: 'france' }
    ]
  },
  {
    id: 'brazil',
    name: 'Brazil',
    sport: 'football',
    keyFree: false,
    leagues: [
      { id: 'bra-seriea', name: 'Brasileirão Série A', provider: 'highlightly', highlightlyId: 'serie-a-brazil', country: 'brazil' },
      { id: 'bra-serieb', name: 'Série B', provider: 'highlightly', highlightlyId: 'serie-b-brazil', country: 'brazil' },
      { id: 'bra-copa', name: 'Copa do Brasil', provider: 'highlightly', highlightlyId: 'copa-do-brasil', country: 'brazil' }
    ]
  },
  {
    id: 'turkey',
    name: 'Turkey',
    sport: 'football',
    keyFree: false,
    leagues: [
      { id: 'tur-superlig', name: 'Süper Lig', provider: 'highlightly', highlightlyId: 'super-lig', country: 'turkey' },
      { id: 'tur-1lig', name: '1. Lig', provider: 'highlightly', highlightlyId: '1-lig', country: 'turkey' },
      { id: 'tur-cup', name: 'Türkiye Kupası', provider: 'highlightly', highlightlyId: 'turkish-cup', country: 'turkey' }
    ]
  }
];

const BASKETBALL_COUNTRIES = [
  {
    id: 'usa',
    name: 'USA (NBA)',
    sport: 'basketball',
    keyFree: false,
    leagues: [
      { id: 'nba', name: 'NBA', provider: 'highlightly', highlightlyId: 'nba', sport: 'basketball', country: 'usa' },
      { id: 'nba-east', name: 'NBA Eastern Conference', provider: 'highlightly', highlightlyId: 'nba', sport: 'basketball', country: 'usa' },
      { id: 'nba-west', name: 'NBA Western Conference', provider: 'highlightly', highlightlyId: 'nba', sport: 'basketball', country: 'usa' }
    ]
  },
  {
    id: 'europe-bb',
    name: 'Europe',
    sport: 'basketball',
    keyFree: false,
    leagues: [
      { id: 'euroleague', name: 'EuroLeague', provider: 'highlightly', highlightlyId: 'euroleague', sport: 'basketball', country: 'europe' },
      { id: 'eurocup', name: 'EuroCup', provider: 'highlightly', highlightlyId: 'eurocup', sport: 'basketball', country: 'europe' },
      { id: 'bbl', name: 'German BBL', provider: 'highlightly', highlightlyId: 'bbl', sport: 'basketball', country: 'europe' }
    ]
  }
];

function decorateCountries(countries, hasHighlightly) {
  return countries.map((c) => {
    const unlocked = Boolean(c.keyFree || hasHighlightly);
    return {
      id: c.id,
      name: c.name,
      sport: c.sport,
      keyFree: c.keyFree,
      unlocked,
      lockReason: unlocked
        ? null
        : 'Needs a free Highlightly API key (Setup). German football works without a key.',
      leagues: c.leagues.map((l) => ({
        id: l.id,
        name: l.name,
        provider: l.provider,
        shortcut: l.shortcut || null,
        highlightlyId: l.highlightlyId || null,
        openligaFallback: l.openligaFallback || null,
        sport: l.sport || c.sport,
        country: l.country || c.id,
        unlocked,
        lockReason: unlocked
          ? null
          : 'Locked: add Highlightly key in Setup for this league.'
      }))
    };
  });
}

function getCatalog({ hasHighlightly, hasOddsApi }) {
  return {
    sports: [
      { id: 'football', name: 'Football', countries: decorateCountries(FOOTBALL_COUNTRIES, hasHighlightly) },
      { id: 'basketball', name: 'Basketball', countries: decorateCountries(BASKETBALL_COUNTRIES, hasHighlightly) }
    ],
    capabilities: {
      hasHighlightly: Boolean(hasHighlightly),
      hasOddsApi: Boolean(hasOddsApi),
      openLigaDb: true,
      injuries: false,
      injuriesNote: 'Free injury lists are not available from our data sources.'
    },
    signupLinks: {
      highlightly: 'https://highlightly.net/',
      oddsApi: 'https://the-odds-api.com/'
    }
  };
}

function findLeague(leagueId) {
  const catalog = getCatalog({ hasHighlightly: true, hasOddsApi: true });
  for (const sport of catalog.sports) {
    for (const country of sport.countries) {
      const league = country.leagues.find((l) => l.id === leagueId);
      if (league) return { league, country, sport: sport.id };
    }
  }
  return null;
}

module.exports = { getCatalog, findLeague, FOOTBALL_COUNTRIES, BASKETBALL_COUNTRIES };
