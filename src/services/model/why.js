/**
 * Transparent bilingual “why” bullets for picks. Honest — never “cannot lose”.
 */

function pushUnique(arr, item) {
  if (!item?.en || !item?.tr) return;
  if (arr.some((x) => x.en === item.en)) return;
  arr.push(item);
}

function formBullet(side, form, localePair = true) {
  if (!form?.played) {
    return {
      en: `${side} recent form unavailable from free sources.`,
      tr: `${side} son form verisi ücretsiz kaynakta yok.`
    };
  }
  const seq = form.sequence || '—';
  return {
    en: `${side} last ${form.played}: ${seq} (GF/GA ${form.gf}/${form.ga}).`,
    tr: `${side} son ${form.played}: ${seq} (GF/GA ${form.gf}/${form.ga}).`
  };
}

function standingBullet(side, standing) {
  if (!standing?.rank) {
    return {
      en: `${side} table row unavailable.`,
      tr: `${side} puan durumu satırı yok.`
    };
  }
  const gd = standing.goalDiff != null ? standing.goalDiff : '—';
  return {
    en: `${side} table #${standing.rank} · ${standing.points} pts · GD ${gd}.`,
    tr: `${side} tablo #${standing.rank} · ${standing.points} puan · Averaj ${gd}.`
  };
}

function eloBullet(homeElo, awayElo) {
  return {
    en: `Current strength (Elo-like): home ${homeElo} vs away ${awayElo}.`,
    tr: `Güncel güç (Elo benzeri): ev ${homeElo} / dep. ${awayElo}.`
  };
}

function h2hBullet(h2h, meetingsSummary) {
  if (meetingsSummary && meetingsSummary.count) {
    const bits = (meetingsSummary.recent || []).slice(0, 3).map((g) => {
      if (g.score) return `${g.home || '?'} ${g.score} ${g.away || '?'}`;
      return String(g.date || '').slice(0, 10);
    });
    const rec = `${meetingsSummary.homeWins}-${meetingsSummary.draws}-${meetingsSummary.awayWins}`;
    const avg =
      meetingsSummary.avgTotal != null
        ? ` · avg ${meetingsSummary.avgTotal}`
        : '';
    return {
      en: `Last meetings ${rec}${avg}: ${bits.join(' · ') || '—'}.`,
      tr: `Son karşılaşmalar ${rec}${
        meetingsSummary.avgTotal != null ? ` · ort. ${meetingsSummary.avgTotal}` : ''
      }: ${bits.join(' · ') || '—'}.`
    };
  }
  if (!Array.isArray(h2h) || !h2h.length) {
    return {
      en: 'No recent H2H / last-meetings sample in free season data.',
      tr: 'Ücretsiz sezon verisinde yakın H2H / karşılaşma yok.'
    };
  }
  const bits = h2h.slice(0, 3).map((g) => {
    if (g.score) return `${g.home || '?'} ${g.score} ${g.away || '?'}`;
    return String(g.date || '').slice(0, 10);
  });
  return {
    en: `H2H sample: ${bits.join(' · ')}.`,
    tr: `H2H örneği: ${bits.join(' · ')}.`
  };
}

function ratesBullet(expHome, expAway, unit = 'goals') {
  const uEn = unit === 'points' ? 'points' : unit === 'goals_hockey' ? 'goals' : 'goals';
  const uTr = unit === 'points' ? 'sayı' : 'gol';
  return {
    en: `Expected ${uEn} ≈ ${expHome.toFixed(2)} – ${expAway.toFixed(2)} from for/against rates.`,
    tr: `Beklenen ${uTr} ≈ ${expHome.toFixed(2)} – ${expAway.toFixed(2)} (atılan/yenilen oranları).`
  };
}

function splitBullet(standing, side) {
  if (!standing) return null;
  if (side === 'home' && standing.homePlayed) {
    return {
      en: `Home split: ${standing.homeWins ?? '—'}W in ${standing.homePlayed} (${standing.homePoints ?? '—'} pts).`,
      tr: `Ev içi: ${standing.homePlayed} maçta ${standing.homeWins ?? '—'}G (${standing.homePoints ?? '—'} puan).`
    };
  }
  if (side === 'away' && standing.awayPlayed) {
    return {
      en: `Away split: ${standing.awayWins ?? '—'}W in ${standing.awayPlayed} (${standing.awayPoints ?? '—'} pts).`,
      tr: `Deplasman: ${standing.awayPlayed} maçta ${standing.awayWins ?? '—'}G (${standing.awayPoints ?? '—'} puan).`
    };
  }
  return null;
}

function restBullet(side, days) {
  if (days == null) return null;
  if (days <= 1) {
    return {
      en: `${side} on short rest (${days}d) — fatigue risk.`,
      tr: `${side} kısa dinlenme (${days}g) — yorgunluk riski.`
    };
  }
  return {
    en: `${side} rest ≈ ${days} day(s).`,
    tr: `${side} dinlenme ≈ ${days} gün.`
  };
}

function lineupsBullet(hasLineups, note) {
  if (hasLineups) {
    return {
      en: note || 'Lineups published for this match.',
      tr: note || 'Bu maç için kadro yayınlandı.'
    };
  }
  return {
    en: note || 'Lineups not published yet (or free source has none).',
    tr: note || 'Kadro henüz yok (veya ücretsiz kaynakta yok).'
  };
}

function injuriesBullet() {
  return {
    en: 'Injuries/absences: free lists unavailable — not factored.',
    tr: 'Sakatlık/eksik: ücretsiz liste yok — modele dahil edilmedi.'
  };
}

function confidenceBullet(score, thin) {
  return {
    en: `Data confidence ${score}/≈4${thin ? ' (thin sample)' : ''}. Estimates ≠ guarantees.`,
    tr: `Veri güveni ${score}/≈4${thin ? ' (ince örneklem)' : ''}. Tahmin ≠ garanti.`
  };
}

/**
 * Build why bullets for a market candidate given match context + strength snapshot.
 */
function buildWhyBullets({ match, ctx, data, strength, expHome, expAway, unit, market, selection }) {
  const bullets = [];
  pushUnique(bullets, formBullet('Home', ctx.homeForm));
  pushUnique(bullets, formBullet('Away', ctx.awayForm));
  pushUnique(bullets, standingBullet('Home', ctx.homeStanding));
  pushUnique(bullets, standingBullet('Away', ctx.awayStanding));
  if (strength) pushUnique(bullets, eloBullet(strength.homeElo, strength.awayElo));
  pushUnique(bullets, h2hBullet(ctx.h2h, ctx.meetingsSummary));
  const hs = splitBullet(ctx.homeStanding, 'home');
  const as = splitBullet(ctx.awayStanding, 'away');
  if (hs) pushUnique(bullets, hs);
  if (as) pushUnique(bullets, as);
  if (expHome != null && expAway != null) {
    pushUnique(bullets, ratesBullet(expHome, expAway, unit || 'goals'));
  }
  const hr = restBullet('Home', ctx.homeRestDays);
  const ar = restBullet('Away', ctx.awayRestDays);
  if (hr) pushUnique(bullets, hr);
  if (ar) pushUnique(bullets, ar);
  pushUnique(bullets, lineupsBullet(Boolean(ctx.lineups || ctx.hasLineups), ctx.lineupsNote));
  pushUnique(
    bullets,
    ctx.injuriesAvailable
      ? {
          en: ctx.injuriesNote || 'Injury notes available from source.',
          tr: ctx.injuriesNote || 'Kaynaktan sakatlık notu var.'
        }
      : injuriesBullet()
  );
  if (data) pushUnique(bullets, confidenceBullet(data.score, data.thin));

  // Market-specific short tip (honest)
  if (market === 'Match Winner' && selection && selection !== 'Draw') {
    pushUnique(bullets, {
      en: `Pick leans ${selection} — highest-confidence ≠ cannot lose.`,
      tr: `Seçim ${selection} yönünde — yüksek güven ≠ kaybetmez.`
    });
  }

  return bullets.slice(0, 10);
}

function formatWhy(bullets, locale = 'en') {
  const loc = locale === 'tr' ? 'tr' : 'en';
  return (bullets || []).map((b) => b[loc] || b.en).filter(Boolean);
}

function reasoningFromBullets(bullets, locale = 'en') {
  return formatWhy(bullets, locale).slice(0, 4).join(' ');
}

module.exports = {
  buildWhyBullets,
  formatWhy,
  reasoningFromBullets,
  formBullet,
  standingBullet,
  injuriesBullet
};
