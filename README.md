# Bet Analytics

Desktop Electron app for football and basketball match betting analytics.

## Install (this PC)

1. Run the per-user installer: `dist\BetAnalytics-Setup-1.0.0.exe`
2. Default install path: `%LOCALAPPDATA%\Programs\Bet Analytics`
3. Desktop and Start Menu shortcuts are created (no admin required)

## Run from source

```powershell
& "C:\Program Files\nodejs\npm.cmd" install
& "C:\Program Files\nodejs\npx.cmd" electron .
```

## Data sources

| Source | Key | What it unlocks |
| --- | --- | --- |
| OpenLigaDB | none | German football (BL1, BL2, BL3) + community Premier League |
| Highlightly | free Basic (100 req/day) | Fixtures, standings, form, H2H, lineups — six football countries + NBA/Euro basketball |
| The Odds API | free (500 credits/month) | Bookmaker odds |

Paste keys in **Setup**. Without keys, German leagues work; other leagues stay locked; odds show model fair odds only.

## Disclaimer

Estimated probabilities only — not guarantees. “Safe” means highest-probability, never “no risk”. Free injury lists are not available.
