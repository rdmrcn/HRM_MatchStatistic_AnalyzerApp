# Bet Analytics

Desktop Electron app for football, basketball, and Counter-Strike bet analytics.

- **German football** key-free via OpenLigaDB
- Other football/basketball leagues via Highlightly (API key)
- CS majors / top-tier via PandaScore (API token)
- Full **TR / EN** UI toggle
- Bet cart / kombin with auto-clear when a leg kicks off
- Retro anthracite + football-green UI

## Run

```bash
npm install
npm start
```

## Build Windows installer (per-user NSIS)

```bash
npm run dist
```

Installer: `dist/BetAnalytics-Setup-1.1.0.exe` → installs to `%LOCALAPPDATA%\Programs\bet-analytics`.

## Docs

See project howto for unlock steps, esports, and cart behaviour.
