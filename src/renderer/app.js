/* global api */

const I18N = {
  tr: {
    brandName: 'Bet Analytics',
    brandSub: 'Maç istihbaratı',
    brandMarkOpen: 'Logoyu büyüt',
    brandMarkClose: 'Kapat',
    brandMarkTitle: 'Bet Analytics',
    navMatches: 'Maçlar',
    navSuggested: 'Önerilen',
    navCart: 'Sepet / Kombin',
    navProfile: 'Profil',
    navHistory: 'Geçmiş',
    navSetup: 'Kurulum',
    sidebarDisclaimer: 'İsabet odaklı tahminler. Garanti yok. Kumar tavsiyesi değildir.',
    viewFlowTitle: 'Maçlar',
    viewFlowSub: 'Spor → ülke → lig → 3 günlük fikstür',
    viewSuggestedTitle: 'Önerilen',
    viewSuggestedSub: 'Seçilen günün bitmemiş maçlarından isabet odaklı kısa liste',
    viewCartTitle: 'Sepet / Kombin',
    viewCartSub: 'Bugün ve sonraki günlerden başlamamış bahisler',
    viewHistoryTitle: 'Geçmiş',
    viewHistorySub: 'Oynanan kombinler ve güvenilirlik',
    viewProfileTitle: 'Profil',
    viewProfileSub: 'Bu bilgisayardaki yerel kullanıcı alanı',
    viewSetupTitle: 'Kurulum',
    viewSetupSub: 'API anahtarları ve veri kaynakları',
    suggestedLede:
      'Seçilen günün analizinden “oynamaya değer” optimum kısa liste. Güvenli = modelin en güvenilir seçimleri — kaybetmez demek değil.',
    suggestedDisclaimer:
      'Tahmini olasılıklar; garanti yok. Orta / Orta-Zor, Geçmiş’teki Moderate 7/10 skor kartına bağlanır. Zor Risk yalnızca araştırma.',
    suggestedThreshold: 'Yalnızca olasılık ≥ (bu bant)',
    suggestedThresholdBand: 'Bant varsayılanı',
    suggestedHardFlag: 'Zor Risk — düşük isabet / yalnızca araştırma. Hobi isabet hedefi için değil.',
    suggestedLoading: 'Seçilen günün bitmemiş maçları analiz edilip Önerilen listesi oluşturuluyor…',
    suggestedEmpty: 'Bu bantta seçilen günde öneri yok — bu normal; zayıf bacak uydurulmaz.',
    suggestedStatus: '{n} öneri · {m} maç analiz · {src}',
    suggestedNoMatches: 'Seçilen günde açılmış liglerde bitmemiş maç yok (veya henüz yüklenmedi).',
    suggestedSegSafe: 'Güvenli',
    suggestedSegMedium: 'Orta',
    suggestedSegMediumHard: 'Orta-Zor',
    suggestedSegHard: 'Zor Risk',
    suggestedTagSafe: 'Güvenli',
    suggestedTagMedium: 'Orta',
    suggestedTagMediumHard: 'Orta-Zor',
    suggestedTagHard: 'Zor Risk · araştırma',
    playWillPlay: 'Oynayacağım',
    playTitle: 'Kombini oyna',
    playLede: 'Yalnızca başlamamış bacaklar kayda alınır. Sepet kickoff’a kadar kalır.',
    playStake: 'Miktar (TRY)',
    playConfirm: 'Onayla ve Geçmiş’e yaz',
    playCancel: 'Vazgeç',
    playOddsLine: 'Tahmini kombin oranı ≈ {odds}',
    playReturnLine: 'Kazanırsa toplam dönüş: {payout} TRY',
    playProfitLine: 'Kâr (stake hariç): {profit} TRY',
    playStakeReturnNote: 'Toplam dönüş = stake + kâr. Stake bakiyeye geri döner varsayımıyla kâr ayrı gösterilir.',
    playNeedLegs: 'Oynanacak başlamamış bacak yok.',
    playNeedStake: 'Geçerli bir TRY miktarı girin.',
    playSaved: 'Geçmiş kaydı oluşturuldu (açık / bekleyen).',
    playError: 'Kayıt oluşturulamadı.',
    historyLede:
      'Oynanan kombinler, stake / dönüş, G–M sonuçları ve risk düzeyine göre güvenilirlik (Orta ≈ 7/10 hedef).',
    historyDisclaimer:
      'Orta (Moderate) için 7/10 bir performans hedefidir — uygulama bunu garanti etmez. Küçük örneklem güveni şişirmez. Olasılıklar tahmindir; skor uydurulmaz.',
    historyRefreshSettle: 'Sonuçları yenile',
    historyEmpty: 'Henüz oynanan kombin yok. Sepet’ten Oynayacağım ile ekleyin.',
    historyOverall: 'Genel',
    historyWL: 'G–M: {w}–{l}',
    historyHitRate: 'İsabet: {rate}',
    historySample: 'Örneklem: {n}',
    historyByRisk: 'Risike göre',
    historyModerateTitle: 'Orta (Moderate) güven hedefi',
    historyModerateTarget: 'Hedef: en az 7/10 isabet (performans ölçütü, garanti değil)',
    historyModerateCurrent: 'Şu an: {rate} ({w}/{n})',
    historyModerateThin: 'Örneklem küçük — 1 kazanmak “%100 güvenilir” demek değildir.',
    historyModerateEmpty: 'Bu seviyede henüz sonuçlanmış bahis yok.',
    historyStatusOpen: 'Açık',
    historyStatusPending: 'Beklemede',
    historyStatusWon: 'Kazandı',
    historyStatusLost: 'Kaybetti',
    historyStake: 'Miktar {n} TRY',
    historyPayout: 'Potansiyel dönüş {n} TRY',
    historyProfit: 'Potansiyel kâr {n} TRY',
    historyOdds: 'Oran {n}',
    historyRisk: 'Risk: {n}',
    historyLostLegs: 'Kaybeden bacaklar',
    historyManual: 'Elle sonuçlandır',
    historyManualWon: 'Kazandı',
    historyManualLost: 'Kaybetti',
    historyManualNote: 'Not (isteğe bağlı)',
    historySettledAt: 'Sonuçlanma: {n}',
    historyFinalScore: 'Skor {n}',
    historyFilterStatus: 'Sonuç filtresi',
    historyFilterAll: 'Tümü',
    historyFilterStakeMin: 'Min miktar (TRY)',
    historyFilterStakeMax: 'Max miktar (TRY)',
    historyFilterPayoutMin: 'Min potansiyel dönüş',
    historyFilterReset: 'Filtreleri sıfırla',
    historyFilterCount: '{shown} / {total} kayıt gösteriliyor',
    historyFilterEmpty: 'Filtrelere uyan kayıt yok.',
    historyDetail: 'Detay',
    historyDetailHide: 'Gizle',
    historyDetailStake: 'Miktar',
    historyDetailPayout: 'Potansiyel dönüş',
    historyDetailProfit: 'Potansiyel kâr',
    historyDetailOdds: 'Kombin oranı',
    historyDetailLegs: 'Bacak',
    historyActualPayout: 'Gerçekleşen dönüş {n} TRY',
    tickerTitle: 'Canlı bant',
    tickerLoading: 'Canlı bant yükleniyor…',
    tickerEmpty: 'Seçilen günde popüler liglerde bitmemiş maç yok (skor uydurulmaz).',
    tickerRefresh: 'Bandı yenile',
    tickerNoOdds: 'oran yok',
    tickerClickHint: 'Analiz için tıklayın',
    themeLabel: 'Tema',
    themeOriginal: 'Orijinal',
    themeRetro: 'Retro 90’lar',
    themeMackolik: 'Mackolik tonu',
    themeNesine: 'Nesine tonu',
    themeNote: 'Palet / his — ticari marka veya logo kopyası değil.',
    dayCouponHint: 'Bugün ve sonraki günlerden bahisleri aynı sepette toplayabilirsiniz.',
    versionLine: 'Sürüm {v} · isabet odaklı tahminler, garanti yok.',
    stepSport: '1 Spor',
    stepCountry: '2 Ülke',
    stepLeague: '3 Lig',
    stepMatch: '4 Maç',
    stepAnalyze: '5 Analiz',
    chooseSport: 'Spor seçin',
    chooseSportLede: 'Futbol, basketbol, buz hokeyi (NHL) ve Counter-Strike majör / üst düzey turnuvalar.',
    regionsMeta: '{n} bölge',
    eventsMeta: '{n} etkinlik',
    backSport: '← Spor',
    backCountry: '← Ülke',
    backLeague: '← Lig',
    backMatches: '← Maçlar',
    countryTitle: 'Ülke / bölge',
    countryLede:
      'Alman futbolu ve NHL anahtarsız. Avrupa’da Şampiyonlar Ligi; İngiltere’de Premier + Championship. Diğerleri Highlightly ister. CS için PandaScore.',
    leagueTitle: 'Üst ligler / turnuvalar',
    leagueLede: 'Seçilen günün bitmemiş maçlarını yüklemek için bir lig seçin.',
    matchHeading: 'Günün maçları',
    matchSub: 'Yalnızca bitmemiş / başlamamış fikstürler · 3 günlük takvim.',
    refresh: 'Yenile',
    loadingMatches: 'Seçilen günün bitmemiş maçları yükleniyor…',
    matchesCount: '{n} bitmemiş maç{src}',
    noMatches: 'Bu ligde seçilen günde bitmemiş maç yok (veya maç günü başlamadı). Daha sonra Yenile deneyin.',
    rateLimitHit:
      'Highlightly limit aşıldı — biraz bekleyin. Önbellekte maç yok / Rate limit — please wait. No cached fixtures.',
    rateLimitCached: 'Limit (429) — önbellek / cached fixtures gösteriliyor',
    analyze: 'Analiz',
    kickoffTbd: 'Başlama saati belirsiz',
    suggestedBets: 'İsabet odaklı öneriler',
    analyzing: 'Mevcut verilerle analiz ediliyor…',
    noSuggestions: 'Bu risk bandında yeterince yüksek güvenli öneri yok — bu normal; zayıf isabetli seçim uydurulmaz.',
    add: 'Sepete ekle',
    added: 'Eklendi',
    cannotAddStarted: 'Maç başladı — sepete eklenemez.',
    blockedByProbFilter: 'Olasılık eşiğinin altında — sepete eklenmedi.',
    bookOdds: 'Oran {n}',
    fairOdds: 'Adil {n} (model)',
    estProb: 'Tahmini olasılık',
    sampleThinBadge: 'İnce örneklem',
    sampleThinNote:
      'Uyarı: form / tablo / H2H örneği ince — olasılık daha az güvenilir; tek bir isabet “kanıt” değildir.',
    winRateNote:
      'Hobi başarısı = zaman içinde isabet oranı (win-per-bets), tek büyük vuruş değil. Tahminler garantisizdir.',
    cartEmpty: 'Sepet boş. Analiz ekranından bahis ekleyin.',
    cartLede:
      'Bugün + sonraki günlerden bacaklar aynı sepette. Kısa, yüksek olasılıklı tercih. Kickoff’ta sepet temizlenir.',
    clearCart: 'Temizle',
    resetDefaults: 'Temizle ve varsayılan',
    resetDefaultsTitle:
      'Sepeti boşaltır; Önerilen’i Güvenli + bant varsayılanına döndürür (ek karmaşıklık yok).',
    resetDefaultsDone: 'Sepet temiz · Önerilen varsayılana döndü.',
    cartClearedStarted: 'Bir maç başladığı için tüm kombin temizlendi.',
    cartAutoClearNote: 'Kural: dahil edilen herhangi bir maç başlarsa (veya biterse) tüm sepet silinir.',
    cartProbFilter: 'Yalnızca olasılık ≥',
    cartProbOff: 'Kapalı',
    cartProbSafe: 'Güvenli (≥%65)',
    cartProbModerate: 'Orta (≥%52)',
    cartSuggestedNote:
      'İsabet notu: varsayılan kısa ve yüksek olasılıklı tutun; aynı maçtan çoklu bacak veya uzun korele kombinler önerilmez.',
    remove: 'Kaldır',
    profileTitle: 'Yerel profil',
    profileLede: 'Yalnızca bu bilgisayarda saklanır. Hesap senkronu yok.',
    displayName: 'Görünen ad',
    homeCountry: 'Ülke odağı',
    saveProfile: 'Profili kaydet',
    profileSaved: 'Profil bu PC’de kaydedildi.',
    setupTitle: 'API anahtarları',
    setupLede:
      'Anahtarlar yalnızca bu makinedeki yerel depoda kalır. Anahtar yoksa kilitli ligler kilitli kalır — canlı skor uydurulmaz.',
    highlightlyBlurb:
      'Ücretsiz Basic: günde 100 istek. Altı futbol ülkesi + NBA/Euro basketbol için fikstür, puan durumu, form, H2H, kadrolar.',
    oddsBlurb:
      'Ücretsiz: ayda 500 kredi. Bahisçi oranları + UCL/EPL fikstür yedek. Anahtar yok/geçersizse Setup’ta uyarılır; model adil oranları kalır.',
    pandascoreBlurb:
      'Ücretsiz Fixtures planı. Counter-Strike majör / üst düzey turnuva fikstürleri. Anahtar yoksa Esports kilitli kalır.',
    pasteHighlightly: 'Highlightly API anahtarını yapıştırın',
    pasteOdds: 'The Odds API anahtarını yapıştırın',
    pastePandascore: 'PandaScore API jetonunu yapıştırın',
    test: 'Test',
    saveKeys: 'Anahtarları kaydet',
    keysSaved: 'Anahtarlar yerel olarak kaydedildi.',
    signup: 'Kayıt →',
    oddsKeyMissing:
      'Odds anahtarı yok veya geçersiz — https://the-odds-api.com adresinden ücretsiz anahtar alın. UCL yine OpenLigaDB / Highlightly önbelleği ile açılabilir.',
    oddsKeyOk: 'Odds API anahtarı geçerli.',
    keyFreeBox:
      '<strong>Anahtarsız yol:</strong> OpenLigaDB (Bundesliga + Şampiyonlar Ligi) + NHL API anahtarsız çalışır.<br/><strong>Sakatlıklar:</strong> Ücretsiz sakatlık listesi yok.<br/><strong>Esports:</strong> CS majörleri için PandaScore jetonu gerekir (Kurulum).',
    goSetup: 'Kuruluma git',
    keyFreeVia: 'Anahtarsız (OpenLigaDB / NHL)',
    needsHighlightly: 'Highlightly anahtarı ister',
    needsPandascore: 'PandaScore jetonu ister',
    lockedClickHint: 'Kilidi açmak için Kurulum’a gidin.',
    riskSafe: 'Güvenli',
    riskModerate: 'Orta',
    riskBold: 'Cesur',
    riskLongshot: 'Uzun bahis',
    riskSafeBlurb: 'Varsayılan · isabet odaklı yüksek güven',
    riskModerateBlurb: 'Esnetme · hâlâ yüksek güven, Safe’ten biraz daha düşük isabet',
    riskBoldBlurb: 'Düşük isabet / yalnızca araştırma',
    riskLongshotBlurb: 'Çok düşük isabet / yalnızca araştırma',
    ctxHomeForm: 'Ev formu',
    ctxAwayForm: 'Deplasman formu',
    ctxHomeTable: 'Ev puan durumu',
    ctxAwayTable: 'Dep. puan durumu',
    ctxH2h: 'H2H',
    ctxLineups: 'Kadrolar',
    ctxInjuries: 'Sakatlıklar',
    ctxSource: 'Veri kaynağı',
    ctxRest: 'Dinlenme / program',
    ctxStrength: 'Güç (Elo)',
    ctxWhy: 'Neden',
    formEmpty: 'Önbellekte henüz bitmiş maç örneği yok',
    standingEmpty: 'Sezon tablosunda sıra yok',
    h2hEmpty: 'Sezon verisinde yakın H2H yok',
    injuriesNote: 'Ücretsiz sakatlık listesi veri kaynaklarımızda yok.',
    capOpenLiga: 'OpenLigaDB',
    capNhl: 'NHL API',
    capHighlightlyOn: 'Highlightly',
    capHighlightlyOff: 'Highlightly kapalı',
    capOddsOn: 'Odds API',
    capOddsOff: 'Odds kapalı',
    capPandaOn: 'PandaScore',
    capPandaOff: 'PandaScore kapalı'
  },
  en: {
    brandName: 'Bet Analytics',
    brandSub: 'Match intelligence',
    brandMarkOpen: 'Enlarge logo',
    brandMarkClose: 'Close',
    brandMarkTitle: 'Bet Analytics',
    navMatches: 'Matches',
    navSuggested: 'Suggested',
    navCart: 'Cart / Combo',
    navProfile: 'Profile',
    navHistory: 'History',
    navSetup: 'Setup',
    sidebarDisclaimer: 'Hit-rate-first estimates. No guarantees. Not gambling advice.',
    viewFlowTitle: 'Matches',
    viewFlowSub: 'Sport → country → league → 3-day fixtures',
    viewSuggestedTitle: 'Suggested',
    viewSuggestedSub: 'Hit-rate-first shortlist from the selected day’s unfinished matches',
    viewCartTitle: 'Cart / Combo',
    viewCartSub: 'Unstarted bets from today and later days in one coupon',
    viewHistoryTitle: 'History',
    viewHistorySub: 'Played combos and trustability',
    viewProfileTitle: 'Profile',
    viewProfileSub: 'Local user area on this PC',
    viewSetupTitle: 'Setup',
    viewSetupSub: 'API keys & data sources',
    suggestedLede:
      'Optimum “worth playing” shortlist from the selected day’s analysis. Safe = most trustworthy by the model — never “cannot lose”.',
    suggestedDisclaimer:
      'Probabilities are estimates; no guarantees. Medium / Medium-Hard map to History Moderate 7/10. Hard Risk is research only.',
    suggestedThreshold: 'Only suggest if probability ≥ (this band)',
    suggestedThresholdBand: 'Band default',
    suggestedHardFlag: 'Hard Risk — low win-rate / research only. Not for hobby hit-rate goals.',
    suggestedLoading: 'Analyzing the selected day’s unfinished matches into Suggested…',
    suggestedEmpty: 'No suggestions in this band for the selected day — expected; weak legs are not invented.',
    suggestedStatus: '{n} picks · {m} matches analyzed · {src}',
    suggestedNoMatches: 'No unfinished matches in unlocked leagues for the selected day (or none loaded yet).',
    suggestedSegSafe: 'Safe',
    suggestedSegMedium: 'Medium',
    suggestedSegMediumHard: 'Medium-Hard',
    suggestedSegHard: 'Hard Risk',
    suggestedTagSafe: 'Safe',
    suggestedTagMedium: 'Medium',
    suggestedTagMediumHard: 'Medium-Hard',
    suggestedTagHard: 'Hard Risk · research',
    playWillPlay: 'I will play',
    playTitle: 'Play this combo',
    playLede: 'Only legs whose matches have not started are recorded. Cart stays until kickoff auto-clear.',
    playStake: 'Stake (TRY)',
    playConfirm: 'Confirm & save to History',
    playCancel: 'Cancel',
    playOddsLine: 'Estimated combo odds ≈ {odds}',
    playReturnLine: 'If win, total return: {payout} TRY',
    playProfitLine: 'Profit (excluding stake): {profit} TRY',
    playStakeReturnNote: 'Total return = stake + profit. Profit is shown separately from stake return.',
    playNeedLegs: 'No unstarted legs available to play.',
    playNeedStake: 'Enter a valid TRY stake.',
    playSaved: 'History entry created (open / pending).',
    playError: 'Could not create history entry.',
    historyLede:
      'Played combos with stake / payout, W–L results, and trustability by risk (Moderate ≈ 7/10 target).',
    historyDisclaimer:
      'For Moderate risk, 7/10 is a performance target — the app does not guarantee it. Small samples do not inflate trust. Probabilities are estimates; scores are never invented.',
    historyRefreshSettle: 'Refresh results',
    historyEmpty: 'No played combos yet. Use I will play from Cart.',
    historyOverall: 'Overall',
    historyWL: 'W–L: {w}–{l}',
    historyHitRate: 'Hit rate: {rate}',
    historySample: 'Sample: {n}',
    historyByRisk: 'By risk',
    historyModerateTitle: 'Moderate trust target',
    historyModerateTarget: 'Target: at least 7/10 hits (performance yardstick, not a guarantee)',
    historyModerateCurrent: 'Now: {rate} ({w}/{n})',
    historyModerateThin: 'Small sample — one win is not “100% trusted”.',
    historyModerateEmpty: 'No settled bets at this level yet.',
    historyStatusOpen: 'Open',
    historyStatusPending: 'Pending',
    historyStatusWon: 'Won',
    historyStatusLost: 'Lost',
    historyStake: 'Stake {n} TRY',
    historyPayout: 'Potential return {n} TRY',
    historyProfit: 'Potential profit {n} TRY',
    historyOdds: 'Odds {n}',
    historyRisk: 'Risk: {n}',
    historyLostLegs: 'Lost legs',
    historyManual: 'Manual settle',
    historyManualWon: 'Won',
    historyManualLost: 'Lost',
    historyManualNote: 'Note (optional)',
    historySettledAt: 'Settled: {n}',
    historyFinalScore: 'Score {n}',
    historyFilterStatus: 'Result filter',
    historyFilterAll: 'All',
    historyFilterStakeMin: 'Min stake (TRY)',
    historyFilterStakeMax: 'Max stake (TRY)',
    historyFilterPayoutMin: 'Min potential return',
    historyFilterReset: 'Reset filters',
    historyFilterCount: 'Showing {shown} / {total} entries',
    historyFilterEmpty: 'No entries match the filters.',
    historyDetail: 'Detail',
    historyDetailHide: 'Hide',
    historyDetailStake: 'Stake',
    historyDetailPayout: 'Potential return',
    historyDetailProfit: 'Potential profit',
    historyDetailOdds: 'Combo odds',
    historyDetailLegs: 'Legs',
    historyActualPayout: 'Actual return {n} TRY',
    tickerTitle: 'Live ticker',
    tickerLoading: 'Loading live ticker…',
    tickerEmpty: 'No unfinished matches in popular leagues for the selected day (scores are never invented).',
    tickerRefresh: 'Refresh ticker',
    tickerNoOdds: 'no odds',
    tickerClickHint: 'Click to analyze',
    themeLabel: 'Theme',
    themeOriginal: 'Original',
    themeRetro: 'Retro 90s',
    themeMackolik: 'Mackolik tone',
    themeNesine: 'Nesine tone',
    themeNote: 'Palette / feel only — no trademark logos or assets.',
    dayCouponHint: 'You can add bets from today and later days into one coupon.',
    versionLine: 'Version {v} · hit-rate-first estimates, no guarantees.',
    stepSport: '1 Sport',
    stepCountry: '2 Country',
    stepLeague: '3 League',
    stepMatch: '4 Match',
    stepAnalyze: '5 Analyze',
    chooseSport: 'Choose a sport',
    chooseSportLede: 'Football, basketball, ice hockey (NHL), and Counter-Strike majors / top-tier events.',
    regionsMeta: '{n} regions',
    eventsMeta: '{n} events',
    backSport: '← Sport',
    backCountry: '← Country',
    backLeague: '← League',
    backMatches: '← Matches',
    countryTitle: 'Country / region',
    countryLede:
      'German football and NHL are key-free. Europe has Champions League; England has Premier + Championship. Others need Highlightly. CS needs PandaScore.',
    leagueTitle: 'Top leagues / events',
    leagueLede: 'Pick a league to load unfinished matches for the selected day.',
    matchHeading: 'Day’s matches',
    matchSub: 'Unfinished / not-started fixtures only · 3-day calendar.',
    refresh: 'Refresh',
    loadingMatches: 'Loading unfinished matches for the selected day…',
    matchesCount: '{n} unfinished match(es){src}',
    noMatches: 'No unfinished matches for the selected day in this league (or the matchday has not started). Try Refresh later.',
    rateLimitHit:
      'Highlightly rate limit — please wait. No cached fixtures. / Limit aşıldı — biraz bekleyin.',
    rateLimitCached: 'Rate limit (429) — showing cached fixtures / önbellek',
    analyze: 'Analyze',
    kickoffTbd: 'Kickoff TBD',
    suggestedBets: 'Hit-rate-first suggestions',
    analyzing: 'Analyzing with available data…',
    noSuggestions: 'No high-confidence picks in this risk band — that is expected; weak hit-rate legs are not invented.',
    add: 'Add to cart',
    added: 'Added',
    cannotAddStarted: 'Match already started — cannot add to cart.',
    blockedByProbFilter: 'Below probability filter — not added.',
    bookOdds: 'Book {n}',
    fairOdds: 'Fair {n} (model)',
    estProb: 'Estimated probability',
    sampleThinBadge: 'Thin sample',
    sampleThinNote:
      'Warning: form / table / H2H sample is thin — probability is less trustworthy; one hit is not proof.',
    winRateNote:
      'Hobby success = win rate over time (wins per bets), not one big hit. Estimates are not guarantees.',
    cartEmpty: 'Cart is empty. Add bets from Analyze.',
    cartLede:
      'Legs from today and later days share one coupon. Prefer short, high-probability picks. Cart clears at kickoff.',
    clearCart: 'Clear',
    resetDefaults: 'Clear & defaults',
    resetDefaultsTitle:
      'Clears the cart; resets Suggested to Safe + band default (no extra complexity).',
    resetDefaultsDone: 'Cart cleared · Suggested back to defaults.',
    cartClearedStarted: 'Entire combo cleared because a match started.',
    cartAutoClearNote: 'Rule: if any included match starts (or finishes), the whole cart is cleared.',
    cartProbFilter: 'Only add if probability ≥',
    cartProbOff: 'Off',
    cartProbSafe: 'Safe (≥65%)',
    cartProbModerate: 'Moderate (≥52%)',
    cartSuggestedNote:
      'Hit-rate note: keep combos short and high-probability by default; same-match multi-legs or long correlated parlays are not recommended.',
    remove: 'Remove',
    profileTitle: 'Local profile',
    profileLede: 'Stored only on this PC. No account sync.',
    displayName: 'Display name',
    homeCountry: 'Home country focus',
    saveProfile: 'Save profile',
    profileSaved: 'Profile saved on this PC.',
    setupTitle: 'API keys',
    setupLede:
      'Keys stay in local app storage on this machine. Without a key, locked leagues stay locked — live scores are never invented.',
    highlightlyBlurb:
      'Free Basic: 100 requests/day. Fixtures, standings, form, H2H, lineups for all six football countries + NBA/Euro basketball.',
    oddsBlurb:
      'Free: 500 credits/month. Bookmaker odds + UCL/EPL fixture fallback. Setup warns if missing/invalid; model fair odds remain.',
    pandascoreBlurb:
      'Free Fixtures plan. Counter-Strike major / top-tier tournament fixtures. Without a token, Esports stays locked.',
    pasteHighlightly: 'Paste Highlightly API key',
    pasteOdds: 'Paste The Odds API key',
    pastePandascore: 'Paste PandaScore API token',
    test: 'Test',
    saveKeys: 'Save keys',
    keysSaved: 'Keys saved locally.',
    signup: 'Sign up →',
    oddsKeyMissing:
      'Odds key missing or invalid — get a free key at https://the-odds-api.com. UCL can still open via OpenLigaDB / Highlightly cache.',
    oddsKeyOk: 'Odds API key is valid.',
    keyFreeBox:
      '<strong>Key-free path:</strong> OpenLigaDB (Bundesliga + Champions League) + NHL API work without a key.<br/><strong>Injuries:</strong> Free injury lists are not available.<br/><strong>Esports:</strong> CS majors need a PandaScore token (Setup).',
    goSetup: 'Go to Setup',
    keyFreeVia: 'Key-free (OpenLigaDB / NHL)',
    needsHighlightly: 'Needs Highlightly key',
    needsPandascore: 'Needs PandaScore token',
    lockedClickHint: 'Open Setup to unlock.',
    riskSafe: 'Safe',
    riskModerate: 'Moderate',
    riskBold: 'Bold',
    riskLongshot: 'Longshot',
    riskSafeBlurb: 'Default · hit-rate-first, high confidence',
    riskModerateBlurb: 'Stretch · still high confidence, slightly lower hit rate than Safe',
    riskBoldBlurb: 'Low win-rate / research only',
    riskLongshotBlurb: 'Very low win-rate / research only',
    ctxHomeForm: 'Home form',
    ctxAwayForm: 'Away form',
    ctxHomeTable: 'Home table',
    ctxAwayTable: 'Away table',
    ctxH2h: 'H2H',
    ctxLineups: 'Lineups',
    ctxInjuries: 'Injuries',
    ctxSource: 'Data source',
    ctxRest: 'Rest / schedule',
    ctxStrength: 'Strength (Elo)',
    ctxWhy: 'Why',
    formEmpty: 'No recent finished sample in cache yet',
    standingEmpty: 'Standing not in season table sample',
    h2hEmpty: 'No recent H2H in season data',
    injuriesNote: 'Free injury lists are not available from our data sources.',
    capOpenLiga: 'OpenLigaDB',
    capNhl: 'NHL API',
    capHighlightlyOn: 'Highlightly',
    capHighlightlyOff: 'Highlightly off',
    capOddsOn: 'Odds API',
    capOddsOff: 'Odds off',
    capPandaOn: 'PandaScore',
    capPandaOff: 'PandaScore off'
  }
};

const state = {
  locale: 'tr',
  theme: 'original',
  appVersion: '1.7.0',
  catalog: null,
  keys: null,
  profile: null,
  sport: null,
  country: null,
  league: null,
  matches: [],
  /** 0 = today, 1 = tomorrow, 2 = day after (Europe/Istanbul) */
  dayOffset: 0,
  daySegments: [],
  selectedMatch: null,
  riskLevel: 1,
  analysis: null,
  coupon: [],
  history: [],
  historyStats: null,
  playPreview: null,
  playPanelOpen: false,
  panel: 'sport',
  currentView: 'flow',
  cartClearedBanner: false,
  /** Cart gate: null = off, 0.65 = Safe, 0.52 = Moderate/Medium */
  cartMinProb: 0.65,
  /** Default hobby focus: Safe, with Medium as the stretch band. */
  suggestedBand: 'safe',
  /** 'band' = use band defaultThreshold; 'off' = none; else numeric string */
  suggestedThresholdMode: 'band',
  suggestedPayload: null,
  suggestedLoading: false,
  tickerItems: [],
  tickerTimer: null,
  historyFilter: {
    status: 'all',
    stakeMin: '',
    stakeMax: '',
    payoutMin: ''
  },
  historyExpanded: {}
};

function tr(key, vars = {}) {
  const pack = I18N[state.locale] || I18N.tr;
  let s = pack[key] ?? I18N.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) {
    s = s.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
  }
  return s;
}

function applyStaticI18n() {
  document.documentElement.lang = state.locale === 'en' ? 'en' : 'tr';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = tr(el.getAttribute('data-i18n'));
  });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    el.innerHTML = tr(el.getAttribute('data-i18n-html'));
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = tr(el.getAttribute('data-i18n-placeholder'));
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', tr(el.getAttribute('data-i18n-aria')));
  });
  document.getElementById('lang-en').classList.toggle('active', state.locale === 'en');
  document.getElementById('lang-tr').classList.toggle('active', state.locale === 'tr');
}

function openBrandLightbox() {
  const box = document.getElementById('brand-lightbox');
  if (!box || !box.hasAttribute('hidden')) return;
  box.removeAttribute('hidden');
  box.setAttribute('aria-hidden', 'false');
  document.getElementById('brand-lightbox-close')?.focus();
}

function closeBrandLightbox() {
  const box = document.getElementById('brand-lightbox');
  if (!box || box.hasAttribute('hidden')) return;
  box.setAttribute('hidden', '');
  box.setAttribute('aria-hidden', 'true');
  document.getElementById('brand-mark-btn')?.focus();
}

function bindBrandLightbox() {
  const openBtn = document.getElementById('brand-mark-btn');
  const box = document.getElementById('brand-lightbox');
  const closeBtn = document.getElementById('brand-lightbox-close');
  if (!openBtn || !box || !closeBtn) return;

  openBtn.addEventListener('click', () => openBrandLightbox());
  closeBtn.addEventListener('click', () => closeBrandLightbox());
  box.querySelectorAll('[data-brand-lightbox-dismiss]').forEach((el) => {
    el.addEventListener('click', () => closeBrandLightbox());
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeBrandLightbox();
  });
}

async function init() {
  bindNav();
  bindLang();
  bindTheme();
  bindSetup();
  bindProfile();
  bindFlow();
  bindHistory();
  bindPlay();
  bindBrandLightbox();
  bindCartProbFilter();
  bindSuggested();
  bindResetDefaults();
  bindTicker();
  await refreshMeta();
  applyTheme(state.theme);
  applyStaticI18n();
  renderAppVersion();
  renderDaySegments();
  syncResetDefaultsTitles();
  renderCapabilities();
  renderProfileChip();
  renderSportGrid();
  await refreshCoupon();
  await refreshHistory(false);
  showView('flow');
  loadTicker(true);
  setInterval(() => {
    pruneCartQuiet();
    settleHistoryQuiet();
  }, 30000);
  window.addEventListener('focus', () => {
    settleHistoryQuiet();
  });
}

async function refreshMeta() {
  state.locale = (await api.getLocale()) || 'tr';
  state.theme = (await api.getTheme()) || 'original';
  try {
    state.appVersion = (await api.getAppVersion()) || '1.7.1';
  } catch {
    state.appVersion = '1.7.1';
  }
  state.catalog = await api.getCatalog();
  state.keys = await api.getKeys();
  state.profile = await api.getProfile();
  try {
    const prefs = (await api.getPrefs()) || {};
    if (prefs.suggestedBand === 'medium' || prefs.suggestedBand === 'safe') {
      state.suggestedBand = prefs.suggestedBand;
    } else {
      state.suggestedBand = 'safe';
    }
    if (prefs.cartMinProb === null) state.cartMinProb = null;
    else if (Number(prefs.cartMinProb) === 0.52) state.cartMinProb = 0.52;
    else state.cartMinProb = 0.65;
    if (Number(prefs.riskLevel) === 2) state.riskLevel = 2;
    else state.riskLevel = 1;
  } catch {
    state.suggestedBand = 'safe';
    state.cartMinProb = 0.65;
    state.riskLevel = 1;
  }
  try {
    state.daySegments = (await api.getDaySegments()) || [];
  } catch {
    state.daySegments = fallbackDaySegments();
  }
}

async function persistPrefs(partial = {}) {
  try {
    const next = await api.setPrefs({
      suggestedBand: partial.suggestedBand ?? state.suggestedBand ?? 'safe',
      cartMinProb: partial.cartMinProb !== undefined ? partial.cartMinProb : state.cartMinProb,
      riskLevel: partial.riskLevel ?? state.riskLevel ?? 1
    });
    if (next?.suggestedBand) state.suggestedBand = next.suggestedBand;
    if (next && 'cartMinProb' in next) state.cartMinProb = next.cartMinProb;
    if (next?.riskLevel) state.riskLevel = next.riskLevel;
  } catch {
    /* local-only persistence best-effort */
  }
}

function fallbackDaySegments() {
  const monthsTr = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const out = [];
  for (let offset = 0; offset <= 2; offset++) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const dayNum = d.getDate();
    const mon = state.locale === 'en' ? monthsEn[d.getMonth()] : monthsTr[d.getMonth()];
    const label =
      state.locale === 'en'
        ? offset === 0
          ? `Today · ${dayNum} ${mon}`
          : offset === 1
            ? `Tomorrow · ${dayNum} ${mon}`
            : `Day after · ${dayNum} ${mon}`
        : offset === 0
          ? `Bugün · ${dayNum} ${mon}`
          : offset === 1
            ? `Yarın · ${dayNum} ${mon}`
            : `Öbür gün · ${dayNum} ${mon}`;
    out.push({
      offset,
      day: d.toISOString().slice(0, 10),
      label
    });
  }
  return out;
}

function applyTheme(theme) {
  const t = ['original', 'retro', 'mackolik', 'nesine'].includes(theme) ? theme : 'original';
  state.theme = t;
  document.documentElement.setAttribute('data-theme', t);
  document.querySelectorAll('.theme-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.theme === t);
  });
  const sel = document.getElementById('profile-theme');
  if (sel) sel.value = t;
}

function bindTheme() {
  document.querySelectorAll('.theme-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const next = await api.setTheme(btn.dataset.theme);
      applyTheme(next);
    });
  });
}

function renderAppVersion() {
  const v = state.appVersion || '1.7.0';
  const el = document.getElementById('app-version');
  if (el) el.textContent = `v${String(v).replace(/^v/i, '')}`;
  const line = document.getElementById('profile-version-line');
  if (line) line.textContent = tr('versionLine', { v: `v${String(v).replace(/^v/i, '')}` });
}

function dayLabelForOffset(offset) {
  const seg = (state.daySegments || []).find((s) => s.offset === offset);
  if (seg?.label) return seg.label;
  return state.locale === 'tr' ? 'Bugün' : 'Today';
}

function renderDaySegments() {
  if (!state.daySegments?.length) state.daySegments = fallbackDaySegments();
  const hosts = [document.getElementById('day-segments'), document.getElementById('day-segments-top')].filter(
    Boolean
  );
  for (const host of hosts) {
    host.innerHTML = '';
    for (const seg of state.daySegments) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `day-seg-btn${state.dayOffset === seg.offset ? ' active' : ''}`;
      btn.dataset.offset = String(seg.offset);
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', state.dayOffset === seg.offset ? 'true' : 'false');
      btn.textContent = seg.label;
      btn.addEventListener('click', async () => {
        if (state.dayOffset === seg.offset) return;
        state.dayOffset = seg.offset;
        state.suggestedPayload = null;
        renderDaySegments();
        updateMatchHeading();
        if (state.league && state.panel === 'match') await loadMatches();
        if (state.currentView === 'suggested') loadSuggested(true);
        loadTicker(true);
      });
      host.appendChild(btn);
    }
  }
}

function updateMatchHeading() {
  if (!state.league) return;
  const heading = document.getElementById('match-heading');
  if (heading) heading.textContent = `${state.league.name} — ${dayLabelForOffset(state.dayOffset)}`;
}

function bindLang() {
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const next = btn.dataset.lang === 'en' ? 'en' : 'tr';
      state.locale = await api.setLocale(next);
      await refreshMeta();
      applyTheme(state.theme);
      applyStaticI18n();
      renderAppVersion();
      renderDaySegments();
      syncResetDefaultsTitles();
      renderCapabilities();
      renderProfileChip();
      // Rewrite current flow panels immediately
      if (state.sport) {
        const fresh = state.catalog.sports.find((s) => s.id === state.sport.id);
        state.sport = fresh || state.sport;
        if (state.country) {
          state.country = state.sport.countries.find((c) => c.id === state.country.id) || null;
        }
        if (state.country && state.league) {
          state.league = state.country.leagues.find((l) => l.id === state.league.id) || null;
        }
      }
      renderSportGrid();
      if (state.panel === 'country' && state.sport) renderCountryGrid();
      if (state.panel === 'league' && state.country) renderLeagueGrid();
      if (state.panel === 'match' && state.league) {
        updateMatchHeading();
      }
      if (state.panel === 'analyze' && state.selectedMatch) {
        renderRiskScale();
        if (state.analysis) {
          document.getElementById('analyze-disclaimer').textContent = state.analysis.disclaimer || tr('sidebarDisclaimer');
          const wr = document.getElementById('analyze-winrate');
          if (wr) wr.textContent = state.analysis.winRateNote || tr('winRateNote');
          const thin = document.getElementById('analyze-thin');
          if (thin) {
            if (state.analysis.sampleThinNote || state.analysis.context?.sampleThin) {
              thin.textContent = state.analysis.sampleThinNote || tr('sampleThinNote');
              thin.classList.remove('hidden');
            } else {
              thin.classList.add('hidden');
            }
          }
          renderContext(state.analysis);
          renderBets(state.analysis.suggestions || []);
        }
      }
      showView(state.currentView);
      if (state.currentView === 'coupon') renderCoupon();
      if (state.currentView === 'history') renderHistory();
      if (state.currentView === 'suggested') {
        renderSuggestedSegments();
        if (state.suggestedPayload) renderSuggestedList();
        else loadSuggested(false);
      }
      if (state.currentView === 'setup') fillSetupForm();
      if (state.currentView === 'profile') fillProfileForm();
      loadTicker(false);
    });
  });
}

function bindNav() {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      await pruneCartQuiet();
      showView(btn.dataset.view);
    });
  });
}

function showView(name) {
  state.currentView = name;
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  document.getElementById(`view-${name}`).classList.add('active');
  const titles = {
    flow: [tr('viewFlowTitle'), tr('viewFlowSub')],
    suggested: [tr('viewSuggestedTitle'), tr('viewSuggestedSub')],
    coupon: [tr('viewCartTitle'), tr('viewCartSub')],
    history: [tr('viewHistoryTitle'), tr('viewHistorySub')],
    profile: [tr('viewProfileTitle'), tr('viewProfileSub')],
    setup: [tr('viewSetupTitle'), tr('viewSetupSub')]
  };
  const t = titles[name] || [tr('brandName'), ''];
  document.getElementById('view-title').textContent = t[0];
  document.getElementById('view-sub').textContent = t[1];
  if (name === 'setup') {
    fillSetupForm();
    refreshSetupKeyStatus();
  }
  if (name === 'profile') fillProfileForm();
  if (name === 'coupon') renderCoupon();
  if (name === 'suggested') {
    renderSuggestedSegments();
    loadSuggested(false);
  }
  if (name === 'history') {
    refreshHistory(true).then(() => renderHistory());
  }
}

function renderCapabilities() {
  const caps = state.catalog?.capabilities || {};
  const el = document.getElementById('cap-pills');
  el.innerHTML = '';
  const pills = [
    { ok: true, text: tr('capOpenLiga') },
    { ok: true, text: tr('capNhl') },
    { ok: caps.hasHighlightly, text: caps.hasHighlightly ? tr('capHighlightlyOn') : tr('capHighlightlyOff') },
    { ok: caps.hasOddsApi, text: caps.hasOddsApi ? tr('capOddsOn') : tr('capOddsOff') },
    { ok: caps.hasPandascore, text: caps.hasPandascore ? tr('capPandaOn') : tr('capPandaOff') }
  ];
  for (const p of pills) {
    const s = document.createElement('span');
    s.className = `pill ${p.ok ? 'ok' : 'warn'}`;
    s.textContent = p.text;
    el.appendChild(s);
  }
}

function renderProfileChip() {
  const name = state.profile?.displayName || 'Analyst';
  document.getElementById('profile-chip').textContent = name;
}

function setStepper(active) {
  document.querySelectorAll('.step').forEach((s) => {
    s.classList.toggle('active', s.dataset.step === active);
  });
}

function showPanel(name) {
  state.panel = name;
  ['sport', 'country', 'league', 'match', 'analyze'].forEach((p) => {
    document.getElementById(`panel-${p}`).classList.toggle('hidden', p !== name);
  });
  setStepper(name === 'analyze' ? 'analyze' : name);
}

function bindFlow() {
  document.querySelectorAll('[data-back]').forEach((btn) => {
    btn.addEventListener('click', () => showPanel(btn.dataset.back));
  });
  document.getElementById('btn-refresh-matches').addEventListener('click', () => loadMatches());
}

function renderSportGrid() {
  const grid = document.getElementById('sport-grid');
  grid.innerHTML = '';
  for (const sport of state.catalog.sports) {
    const btn = document.createElement('button');
    btn.className = 'choice';
    const metaKey = sport.id === 'esports' ? 'eventsMeta' : 'regionsMeta';
    btn.innerHTML = `<div class="title">${escapeHtml(sport.name)}</div><div class="meta">${escapeHtml(
      tr(metaKey, { n: sport.countries.length })
    )}</div>`;
    btn.addEventListener('click', () => {
      state.sport = sport;
      state.country = null;
      state.league = null;
      document.getElementById('lock-banner').classList.add('hidden');
      renderCountryGrid();
      showPanel('country');
    });
    grid.appendChild(btn);
  }
}

function renderCountryGrid() {
  const grid = document.getElementById('country-grid');
  const banner = document.getElementById('lock-banner');
  banner.classList.add('hidden');
  grid.innerHTML = '';
  for (const c of state.sport.countries) {
    const btn = document.createElement('button');
    btn.className = `choice${c.unlocked ? '' : ' locked'}${c.bigEvent ? ' big-event' : ''}`;
    const meta = c.keyFree
      ? tr('keyFreeVia')
      : c.needsPandascore
        ? tr('needsPandascore')
        : c.bigEvent
          ? state.locale === 'tr'
            ? 'Büyük organizasyon · Highlightly'
            : 'Big event · Highlightly'
          : tr('needsHighlightly');
    btn.innerHTML = `
      <div class="title">${escapeHtml(c.name)}</div>
      <div class="meta">${escapeHtml(meta)}</div>
      ${c.unlocked ? '' : `<div class="lock">${escapeHtml(c.lockReason || tr('lockedClickHint'))}</div>`}
    `;
    btn.addEventListener('click', () => {
      if (!c.unlocked) {
        banner.classList.remove('hidden');
        banner.innerHTML = `${escapeHtml(c.lockReason || tr('lockedClickHint'))}<br/><button class="btn primary" id="btn-go-setup">${escapeHtml(
          tr('goSetup')
        )}</button>`;
        document.getElementById('btn-go-setup').addEventListener('click', () => {
          document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
          document.querySelector('.nav-btn[data-view="setup"]').classList.add('active');
          showView('setup');
        });
        return;
      }
      state.country = c;
      state.league = null;
      banner.classList.add('hidden');
      renderLeagueGrid();
      showPanel('league');
    });
    grid.appendChild(btn);
  }
}

function renderLeagueGrid() {
  const grid = document.getElementById('league-grid');
  grid.innerHTML = '';
  for (const l of state.country.leagues) {
    const btn = document.createElement('button');
    btn.className = `choice${l.unlocked ? '' : ' locked'}`;
    btn.innerHTML = `
      <div class="title">${escapeHtml(l.name)}</div>
      <div class="meta">${escapeHtml(l.provider)}</div>
      ${l.unlocked ? '' : `<div class="lock">${escapeHtml(l.lockReason || tr('lockedClickHint'))}</div>`}
    `;
    btn.addEventListener('click', async () => {
      if (!l.unlocked) {
        document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
        document.querySelector('.nav-btn[data-view="setup"]').classList.add('active');
        showView('setup');
        return;
      }
      state.league = l;
      showPanel('match');
      updateMatchHeading();
      renderDaySegments();
      await loadMatches();
    });
    grid.appendChild(btn);
  }
}

async function loadMatches() {
  const status = document.getElementById('match-status');
  const list = document.getElementById('match-list');
  const refreshBtn = document.getElementById('btn-refresh-matches');
  status.textContent = tr('loadingMatches');
  status.className = 'status-line';
  list.innerHTML = '';
  try {
    const res = await api.getMatches(state.league.id, { dayOffset: state.dayOffset });
    if (!res.ok) {
      const errText =
        res.rateLimited ? res.error || tr('rateLimitHit') : res.error || 'Error';
      status.textContent = errText;
      status.className = 'status-line err';
      if (res.rateLimited) {
        list.innerHTML = `<div class="empty">${escapeHtml(errText)}</div>`;
        if (refreshBtn && res.retryAfterMs) {
          refreshBtn.disabled = true;
          const unlockAt = Date.now() + Math.min(Number(res.retryAfterMs) || 20000, 120000);
          const prev = refreshBtn.dataset.rateUnlock;
          refreshBtn.dataset.rateUnlock = String(unlockAt);
          if (!prev) {
            const tick = () => {
              const until = Number(refreshBtn.dataset.rateUnlock || 0);
              if (Date.now() >= until) {
                refreshBtn.disabled = false;
                delete refreshBtn.dataset.rateUnlock;
                return;
              }
              setTimeout(tick, 1000);
            };
            setTimeout(tick, 1000);
          }
        }
      } else if (res.locked) {
        const probe = res.probe ? `<div class="tiny muted" style="margin-top:0.5rem">${escapeHtml(res.probe.url || '')}</div>` : '';
        list.innerHTML = `<div class="empty">${escapeHtml(res.error)}<br/><button class="btn primary" id="btn-lock-setup">${escapeHtml(
          tr('goSetup')
        )}</button>${probe}</div>`;
        document.getElementById('btn-lock-setup')?.addEventListener('click', () => {
          document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
          document.querySelector('.nav-btn[data-view="setup"]').classList.add('active');
          showView('setup');
        });
      }
      return;
    }
    state.matches = res.matches || [];
    const src = res.source ? ` · ${res.source}` : '';
    const note = res.note ? ` · ${res.note}` : res.rateLimited ? ` · ${tr('rateLimitCached')}` : '';
    status.textContent = tr('matchesCount', { n: state.matches.length, src }) + note;
    status.className = res.rateLimited || String(res.source || '').includes('stale') ? 'status-line warn' : 'status-line ok';
    if (!state.matches.length) {
      list.innerHTML = `<div class="empty">${escapeHtml(tr('noMatches'))}</div>`;
      return;
    }
    for (const m of state.matches) {
      const row = document.createElement('div');
      row.className = 'match-row';
      const when = formatKickoff(m.kickoff);
      const tag = m.tournament ? ` · ${m.tournament}` : '';
      row.innerHTML = `
        <div>
          <div class="match-teams">${escapeHtml(m.home)} vs ${escapeHtml(m.away)}</div>
          <div class="match-meta">${escapeHtml(when)} · ${escapeHtml(m.provider || '')}${escapeHtml(tag)}</div>
        </div>
        <button class="btn primary">${escapeHtml(tr('analyze'))}</button>
      `;
      row.addEventListener('click', () => openAnalyze(m));
      list.appendChild(row);
    }
  } catch (e) {
    status.textContent = e.message || String(e);
    status.className = 'status-line err';
  }
}

function formatKickoff(iso) {
  if (!iso) return tr('kickoffTbd');
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString(state.locale === 'tr' ? 'tr-TR' : 'en-GB', {
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    day: 'numeric',
    month: 'short'
  });
}

function matchStarted(m) {
  if (!m) return true;
  if (m.finished || m.started) return true;
  if (m.notStarted === false) return true;
  if (!m.kickoff) return false;
  const t = new Date(m.kickoff).getTime();
  return !Number.isNaN(t) && t <= Date.now();
}

async function openAnalyze(match) {
  state.selectedMatch = match;
  // Keep Safe (1) / Medium-Moderate (2) hobby focus; never jump to research bands.
  if (state.riskLevel !== 1 && state.riskLevel !== 2) state.riskLevel = 1;
  showPanel('analyze');
  document.getElementById('analyze-title').textContent = `${match.home} vs ${match.away}`;
  document.getElementById('analyze-sub').textContent = `${state.league.name} · ${formatKickoff(match.kickoff)}`;
  renderRiskScale();
  await runAnalysis();
}

function renderRiskScale() {
  const el = document.getElementById('risk-scale');
  el.innerHTML = '';
  const risks = [
    { id: 1, label: tr('riskSafe'), blurb: tr('riskSafeBlurb') },
    { id: 2, label: tr('riskModerate'), blurb: tr('riskModerateBlurb') },
    { id: 3, label: tr('riskBold'), blurb: tr('riskBoldBlurb') },
    { id: 4, label: tr('riskLongshot'), blurb: tr('riskLongshotBlurb') }
  ];
  for (const r of risks) {
    const btn = document.createElement('button');
    const research = r.id >= 3 ? ' research' : '';
    btn.className = `risk-btn${r.id === state.riskLevel ? ' active' : ''}${research}`;
    btn.title = r.blurb;
    btn.innerHTML = `<span class="rlabel">${r.id}. ${escapeHtml(r.label)}</span><span class="rblurb">${escapeHtml(
      r.blurb
    )}</span>`;
    btn.addEventListener('click', async () => {
      state.riskLevel = r.id;
      if (r.id === 1 || r.id === 2) persistPrefs({ riskLevel: r.id });
      renderRiskScale();
      await runAnalysis();
    });
    el.appendChild(btn);
  }
}

async function runAnalysis() {
  const betList = document.getElementById('bet-list');
  const ctx = document.getElementById('context-grid');
  const disc = document.getElementById('analyze-disclaimer');
  const winRate = document.getElementById('analyze-winrate');
  const thin = document.getElementById('analyze-thin');
  const oddsNote = document.getElementById('odds-note');
  betList.innerHTML = `<div class="empty">${escapeHtml(tr('analyzing'))}</div>`;
  ctx.innerHTML = '';
  if (thin) {
    thin.classList.add('hidden');
    thin.textContent = '';
  }
  try {
    const res = await api.analyzeMatch({ match: state.selectedMatch, riskLevel: state.riskLevel });
    if (!res.ok) {
      betList.innerHTML = `<div class="empty">${escapeHtml(res.error || 'Analysis failed')}</div>`;
      return;
    }
    state.analysis = res;
    disc.textContent = res.disclaimer;
    if (winRate) winRate.textContent = res.winRateNote || tr('winRateNote');
    if (thin) {
      if (res.sampleThinNote || res.context?.sampleThin) {
        thin.textContent = res.sampleThinNote || tr('sampleThinNote');
        thin.classList.remove('hidden');
      } else {
        thin.classList.add('hidden');
      }
    }
    oddsNote.textContent = res.oddsNote || '';
    renderContext(res);
    renderBets(res.suggestions || []);
  } catch (e) {
    betList.innerHTML = `<div class="empty">${escapeHtml(e.message || String(e))}</div>`;
  }
}

function renderContext(res) {
  const c = res.context || {};
  const strength = c.strength
    ? `Elo ${c.strength.homeElo} / ${c.strength.awayElo} · P(home)≈${Math.round((c.strength.homeWin2 || 0) * 100)}%`
    : '—';
  const rest = `H ${c.homeRestDays != null ? c.homeRestDays + 'd' : '—'} · A ${
    c.awayRestDays != null ? c.awayRestDays + 'd' : '—'
  }`;
  const items = [
    { h: tr('ctxHomeForm'), p: formLine(c.homeForm) },
    { h: tr('ctxAwayForm'), p: formLine(c.awayForm) },
    { h: tr('ctxHomeTable'), p: standingLine(c.homeStanding) },
    { h: tr('ctxAwayTable'), p: standingLine(c.awayStanding) },
    { h: tr('ctxH2h'), p: h2hLine(c.h2h) },
    { h: tr('ctxStrength'), p: strength },
    { h: tr('ctxRest'), p: rest },
    { h: tr('ctxLineups'), p: c.lineupsNote || 'n/a' },
    { h: tr('ctxInjuries'), p: res.injuriesNote || tr('injuriesNote') },
    { h: tr('ctxSource'), p: `${c.source || 'n/a'}${c.dataConfidence != null ? ` · conf ${c.dataConfidence}` : ''}` }
  ];
  const grid = document.getElementById('context-grid');
  grid.innerHTML = items
    .map((i) => `<div class="ctx"><h4>${escapeHtml(i.h)}</h4><p>${escapeHtml(i.p)}</p></div>`)
    .join('');
  if (res.ultraNote) {
    const note = document.createElement('div');
    note.className = 'ctx';
    note.innerHTML = `<h4>Ultra</h4><p>${escapeHtml(res.ultraNote)}</p>`;
    grid.appendChild(note);
  }
}

function formLine(f) {
  if (!f || !f.played) return tr('formEmpty');
  return `Last ${f.played}: ${f.sequence || '—'} · ${f.pts} pts · GF/GA ${f.gf}/${f.ga}`;
}

function standingLine(s) {
  if (!s) return tr('standingEmpty');
  const split =
    s.homePlayed || s.awayPlayed
      ? ` · H ${s.homeWins ?? '—'}/${s.homePlayed ?? '—'} A ${s.awayWins ?? '—'}/${s.awayPlayed ?? '—'}`
      : '';
  return `#${s.rank} · ${s.points} pts · GD ${s.goalDiff ?? '—'}${split}`;
}

function h2hLine(h2h) {
  if (!h2h || !h2h.length) return tr('h2hEmpty');
  return h2h
    .slice(0, 3)
    .map((x) => (x.score ? `${x.home} ${x.score} ${x.away}` : JSON.stringify(x).slice(0, 40)))
    .join(' · ');
}

function whyBulletsHtml(s) {
  const bullets = Array.isArray(s.whyBullets) ? s.whyBullets : [];
  if (!bullets.length) return '';
  const loc = state.locale === 'en' ? 'en' : 'tr';
  const lines = bullets
    .map((b) => (typeof b === 'string' ? b : b[loc] || b.en || b.tr || ''))
    .filter(Boolean)
    .slice(0, 5);
  if (!lines.length) return '';
  return `<ul class="why-list" aria-label="${escapeHtml(tr('ctxWhy'))}">${lines
    .map((line) => `<li>${escapeHtml(line)}</li>`)
    .join('')}</ul>`;
}

function suggestionProb(s) {
  if (s.probabilityRaw != null) return Number(s.probabilityRaw);
  if (s.probability != null) return Number(s.probability) / 100;
  return 0;
}

function passesCartProbFilter(s) {
  if (state.cartMinProb == null) return true;
  return suggestionProb(s) >= state.cartMinProb;
}

function renderBets(suggestions) {
  const list = document.getElementById('bet-list');
  list.innerHTML = '';
  if (!suggestions.length) {
    list.innerHTML = `<div class="empty">${escapeHtml(tr('noSuggestions'))}</div>`;
    return;
  }
  const started = matchStarted(state.selectedMatch);
  for (const s of suggestions) {
    const row = document.createElement('div');
    row.className = 'bet-row';
    const oddsText =
      s.oddsDisplay != null ? tr('bookOdds', { n: s.oddsDisplay }) : tr('fairOdds', { n: s.modelFairOdds ?? '—' });
    const thinBadge = s.sampleThin
      ? `<span class="thin-badge">${escapeHtml(tr('sampleThinBadge'))}</span>`
      : '';
    const whyHtml = whyBulletsHtml(s);
    row.innerHTML = `
      <div class="bet-main">
        <div class="market">${escapeHtml(s.market)}${thinBadge}</div>
        <div class="selection">${escapeHtml(s.selection)}</div>
        <div class="reason">${escapeHtml(s.reasoning)}</div>
        ${whyHtml}
        <div class="reason" style="margin-top:0.25rem">${escapeHtml(s.oddsNote || '')}</div>
      </div>
      <div class="bet-stats">
        <div class="prob-label">${escapeHtml(tr('estProb'))}</div>
        <div class="prob">${s.probability}%</div>
        <div class="odds">${escapeHtml(oddsText)}</div>
      </div>
      <button class="btn primary" ${started ? 'disabled' : ''}>${escapeHtml(started ? tr('cannotAddStarted') : tr('add'))}</button>
    `;
    const addBtn = row.querySelector('button');
    addBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (matchStarted(state.selectedMatch)) {
        addBtn.textContent = tr('cannotAddStarted');
        addBtn.disabled = true;
        return;
      }
      if (!passesCartProbFilter(s)) {
        addBtn.textContent = tr('blockedByProbFilter');
        setTimeout(() => {
          if (!addBtn.disabled) addBtn.textContent = tr('add');
        }, 1600);
        return;
      }
      const payload = {
        ...s,
        kickoff: state.selectedMatch.kickoff,
        started: state.selectedMatch.started,
        finished: state.selectedMatch.finished,
        notStarted: state.selectedMatch.notStarted,
        home: state.selectedMatch.home,
        away: state.selectedMatch.away,
        leagueId: state.selectedMatch.leagueId || state.league?.id || null,
        leagueName: state.selectedMatch.leagueName || state.league?.name || null,
        sport: state.selectedMatch.sport || state.sport?.id || null,
        provider: state.selectedMatch.provider || null,
        riskLevel: state.riskLevel,
        cartOdds: s.cartOdds != null ? s.cartOdds : s.oddsDisplay != null ? s.oddsDisplay : s.modelFairOdds
      };
      const res = await api.addToCoupon(payload);
      if (res && res.ok === false && res.error === 'started') {
        addBtn.textContent = tr('cannotAddStarted');
        addBtn.disabled = true;
        return;
      }
      await refreshCoupon();
      addBtn.textContent = tr('added');
      addBtn.disabled = true;
    });
    list.appendChild(row);
  }
}

function suggestedSegLabel(id) {
  switch (id) {
    case 'safe':
      return tr('suggestedSegSafe');
    case 'medium':
      return tr('suggestedSegMedium');
    case 'mediumHard':
      return tr('suggestedSegMediumHard');
    case 'hard':
      return tr('suggestedSegHard');
    default:
      return id;
  }
}

function suggestedTagLabel(id) {
  switch (id) {
    case 'safe':
      return tr('suggestedTagSafe');
    case 'medium':
      return tr('suggestedTagMedium');
    case 'mediumHard':
      return tr('suggestedTagMediumHard');
    case 'hard':
      return tr('suggestedTagHard');
    default:
      return id;
  }
}

function suggestedThresholdPayload() {
  const mode = state.suggestedThresholdMode;
  const band = state.suggestedBand || 'safe';
  if (mode === 'off') {
    return { thresholds: { safe: null, medium: null, mediumHard: null, hard: null } };
  }
  if (mode === 'band') return { thresholds: {} };
  const n = Number(mode);
  if (!Number.isFinite(n)) return { thresholds: {} };
  return { thresholds: { [band]: n } };
}

function bindSuggested() {
  document.getElementById('btn-refresh-suggested')?.addEventListener('click', () => loadSuggested(true));
  document.getElementById('suggested-threshold')?.addEventListener('change', async (e) => {
    state.suggestedThresholdMode = e.target.value || 'band';
    await loadSuggested(true);
  });
}

function syncResetDefaultsTitles() {
  const title = tr('resetDefaultsTitle');
  document.querySelectorAll('#btn-reset-defaults-suggested, #btn-reset-defaults-cart').forEach((btn) => {
    btn.setAttribute('title', title);
  });
}

function syncSuggestedThresholdSelect() {
  const sel = document.getElementById('suggested-threshold');
  if (sel) sel.value = state.suggestedThresholdMode || 'band';
}

function syncCartProbFilterSelect() {
  const sel = document.getElementById('cart-prob-filter');
  if (!sel) return;
  sel.value = state.cartMinProb == null ? 'off' : state.cartMinProb >= 0.64 ? 'safe' : 'moderate';
}

async function resetCartAndSuggestedDefaults() {
  await api.clearCoupon();
  await refreshCoupon();
  state.cartClearedBanner = false;
  state.playPanelOpen = false;
  state.playPreview = null;
  const playPanel = document.getElementById('play-panel');
  if (playPanel) playPanel.classList.add('hidden');
  const clearedBanner = document.getElementById('cart-cleared-banner');
  if (clearedBanner) clearedBanner.classList.add('hidden');

  state.suggestedBand = 'safe';
  state.suggestedThresholdMode = 'band';
  state.cartMinProb = 0.65;
  state.riskLevel = 1;
  await persistPrefs({ suggestedBand: 'safe', cartMinProb: 0.65, riskLevel: 1 });
  syncSuggestedThresholdSelect();
  syncCartProbFilterSelect();

  if (state.suggestedPayload) {
    // Re-apply band-default thresholds without inventing complexity
    await loadSuggested(true);
  } else {
    renderSuggestedSegments();
    renderSuggestedList();
  }
  renderCoupon();

  const suggestedStatus = document.getElementById('suggested-status');
  if (suggestedStatus) {
    suggestedStatus.textContent = tr('resetDefaultsDone');
    suggestedStatus.className = 'status-line ok';
  }
  const cartBanner = document.getElementById('cart-cleared-banner');
  if (cartBanner) {
    cartBanner.textContent = tr('resetDefaultsDone');
    cartBanner.classList.remove('hidden');
  }
}

function bindResetDefaults() {
  const handler = () => {
    resetCartAndSuggestedDefaults().catch((e) => {
      console.error(e);
    });
  };
  document.getElementById('btn-reset-defaults-suggested')?.addEventListener('click', handler);
  document.getElementById('btn-reset-defaults-cart')?.addEventListener('click', handler);
}

function renderSuggestedSegments() {
  const el = document.getElementById('suggested-segments');
  if (!el) return;
  const bands = state.suggestedPayload?.bands || [
    { id: 'safe', research: false },
    { id: 'medium', research: false },
    { id: 'mediumHard', research: false },
    { id: 'hard', research: true }
  ];
  el.innerHTML = '';
  for (const b of bands) {
    const btn = document.createElement('button');
    const research = b.research || b.id === 'hard' ? ' research' : '';
    btn.type = 'button';
    btn.className = `risk-btn suggested-seg${b.id === state.suggestedBand ? ' active' : ''}${research}`;
    btn.dataset.band = b.id;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', b.id === state.suggestedBand ? 'true' : 'false');
    const count = state.suggestedPayload?.byBand?.[b.id]?.length ?? '·';
    const blurb =
      b.blurb ||
      (state.suggestedPayload?.bands || []).find((x) => x.id === b.id)?.blurb ||
      '';
    btn.innerHTML = `<span class="rlabel">${escapeHtml(suggestedSegLabel(b.id))}</span><span class="rblurb">${escapeHtml(
      blurb
    )}</span><span class="seg-count">${count}</span>`;
    btn.addEventListener('click', () => {
      state.suggestedBand = b.id;
      persistPrefs({ suggestedBand: b.id === 'medium' ? 'medium' : b.id === 'safe' ? 'safe' : state.suggestedBand });
      renderSuggestedSegments();
      renderSuggestedList();
    });
    el.appendChild(btn);
  }
}

function updateSuggestedBadge() {
  const n = state.suggestedPayload?.byBand?.safe?.length || 0;
  const badge = document.getElementById('suggested-count');
  if (badge) badge.textContent = String(n);
}

async function loadSuggested(force) {
  if (state.suggestedLoading) return;
  if (!force && state.suggestedPayload) {
    renderSuggestedSegments();
    renderSuggestedList();
    return;
  }
  state.suggestedLoading = true;
  const list = document.getElementById('suggested-list');
  const status = document.getElementById('suggested-status');
  if (list) list.innerHTML = `<div class="empty">${escapeHtml(tr('suggestedLoading'))}</div>`;
  if (status) status.textContent = '';
  try {
    const res = await api.getSuggestedToday({
      ...suggestedThresholdPayload(),
      dayOffset: state.dayOffset
    });
    state.suggestedPayload = res;
    if (!state.suggestedBand) state.suggestedBand = res.defaultBand || 'safe';
    const disc = document.getElementById('suggested-disclaimer');
    if (disc) disc.textContent = res.disclaimer || tr('sidebarDisclaimer');
    const wr = document.getElementById('suggested-winrate');
    if (wr) wr.textContent = res.winRateNote || tr('winRateNote');
    updateSuggestedBadge();
    renderSuggestedSegments();
    renderSuggestedList();
  } catch (e) {
    if (list) list.innerHTML = `<div class="empty">${escapeHtml(e.message || String(e))}</div>`;
  } finally {
    state.suggestedLoading = false;
  }
}

function renderSuggestedList() {
  const list = document.getElementById('suggested-list');
  const status = document.getElementById('suggested-status');
  const blurbEl = document.getElementById('suggested-band-blurb');
  const flag = document.getElementById('suggested-research-flag');
  if (!list) return;

  const payload = state.suggestedPayload;
  const bandId = state.suggestedBand || 'safe';
  const bandMeta = (payload?.bands || []).find((b) => b.id === bandId);
  if (blurbEl) blurbEl.textContent = bandMeta?.blurb || '';
  if (flag) {
    if (bandId === 'hard' || bandMeta?.research) {
      flag.classList.remove('hidden');
      flag.textContent = payload?.hardResearchNote || tr('suggestedHardFlag');
    } else {
      flag.classList.add('hidden');
    }
  }

  if (!payload) {
    list.innerHTML = `<div class="empty">${escapeHtml(tr('suggestedLoading'))}</div>`;
    return;
  }

  const picks = payload.byBand?.[bandId] || [];
  const src = (payload.sources || []).join(', ') || '—';
  if (status) {
    if (!payload.matchCount) status.textContent = tr('suggestedNoMatches');
    else {
      const base = tr('suggestedStatus', {
        n: picks.length,
        m: payload.analyzedCount ?? payload.matchCount,
        src
      });
      status.textContent = payload.upcomingNote ? `${base} · ${payload.upcomingNote}` : base;
    }
  }

  list.innerHTML = '';
  if (!picks.length) {
    list.innerHTML = `<div class="empty">${escapeHtml(tr('suggestedEmpty'))}</div>`;
    return;
  }

  for (const s of picks) {
    const row = document.createElement('div');
    row.className = `bet-row suggested-row${s.researchOnly ? ' research-row' : ''}`;
    const oddsText =
      s.oddsDisplay != null ? tr('bookOdds', { n: s.oddsDisplay }) : tr('fairOdds', { n: s.modelFairOdds ?? '—' });
    const started = matchStarted(s) || matchStarted({
      kickoff: s.kickoff,
      started: s.started,
      finished: s.finished,
      notStarted: s.notStarted
    });
    const thinBadge = s.sampleThin
      ? `<span class="thin-badge">${escapeHtml(tr('sampleThinBadge'))}</span>`
      : '';
    const riskTag = `<span class="risk-tag${s.researchOnly ? ' research' : ''}">${escapeHtml(
      suggestedTagLabel(s.suggestedBand || bandId)
    )}</span>`;
    row.innerHTML = `
      <div class="bet-main">
        <div class="match-teams suggested-match">${escapeHtml(s.matchLabel || `${s.home} vs ${s.away}`)}</div>
        <div class="market">${escapeHtml(s.market)}${thinBadge} ${riskTag}</div>
        <div class="selection">${escapeHtml(s.selection)}</div>
        <div class="reason">${escapeHtml(s.reasoning || '')}</div>
        ${whyBulletsHtml(s)}
      </div>
      <div class="bet-stats">
        <div class="prob-label">${escapeHtml(tr('estProb'))}</div>
        <div class="prob">${s.probability}%</div>
        <div class="odds">${escapeHtml(oddsText)}</div>
      </div>
      <button class="btn primary" ${started ? 'disabled' : ''}>${escapeHtml(
        started ? tr('cannotAddStarted') : tr('add')
      )}</button>
    `;
    const addBtn = row.querySelector('button');
    addBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (started) {
        addBtn.textContent = tr('cannotAddStarted');
        addBtn.disabled = true;
        return;
      }
      if (!passesCartProbFilter(s)) {
        addBtn.textContent = tr('blockedByProbFilter');
        setTimeout(() => {
          if (!addBtn.disabled) addBtn.textContent = tr('add');
        }, 1600);
        return;
      }
      const payloadBet = {
        ...s,
        riskLevel: s.riskLevel || bandMeta?.historyRiskLevel || 1,
        cartOdds: s.cartOdds != null ? s.cartOdds : s.oddsDisplay != null ? s.oddsDisplay : s.modelFairOdds
      };
      const res = await api.addToCoupon(payloadBet);
      if (res && res.ok === false && res.error === 'started') {
        addBtn.textContent = tr('cannotAddStarted');
        addBtn.disabled = true;
        return;
      }
      await refreshCoupon();
      addBtn.textContent = tr('added');
      addBtn.disabled = true;
    });
    list.appendChild(row);
  }
}

async function pruneCartQuiet() {
  const res = await api.pruneCoupon();
  state.coupon = res.legs || [];
  document.getElementById('coupon-count').textContent = String(state.coupon.length);
  if (res.cleared) {
    state.cartClearedBanner = true;
    if (state.currentView === 'coupon') renderCoupon();
  }
}

async function refreshCoupon() {
  const res = await api.getCoupon();
  state.coupon = res.legs || [];
  if (res.cleared) state.cartClearedBanner = true;
  document.getElementById('coupon-count').textContent = String(state.coupon.length);
}

function parseStakeInput(raw) {
  const n = Number(String(raw || '').replace(',', '.').trim());
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100) / 100;
}

function riskLabel(level) {
  switch (Number(level)) {
    case 1:
      return tr('riskSafe');
    case 2:
      return tr('riskModerate');
    case 3:
      return tr('riskBold');
    case 4:
      return tr('riskLongshot');
    default:
      return '—';
  }
}

function statusLabel(status) {
  switch (status) {
    case 'won':
      return tr('historyStatusWon');
    case 'lost':
      return tr('historyStatusLost');
    case 'pending':
      return tr('historyStatusPending');
    default:
      return tr('historyStatusOpen');
  }
}

function formatPct(rate) {
  if (rate == null || Number.isNaN(rate)) return '—';
  return `${Math.round(rate * 1000) / 10}%`;
}

function updatePlayPayout() {
  const el = document.getElementById('play-payout');
  if (!el) return;
  const preview = state.playPreview;
  const stake = parseStakeInput(document.getElementById('play-stake')?.value);
  if (!preview || !preview.count) {
    el.innerHTML = escapeHtml(tr('playNeedLegs'));
    return;
  }
  const odds = preview.totalOdds > 0 ? preview.totalOdds : 0;
  const oddsTxt = odds > 0 ? String(Math.round(odds * 1000) / 1000) : '—';
  let html = `${escapeHtml(tr('playOddsLine', { odds: oddsTxt }))}<br/>`;
  html += `<span class="tiny">${preview.count} ${state.locale === 'tr' ? 'bacak' : 'legs'}</span><br/>`;
  if (stake != null && odds > 0) {
    const payout = Math.round(stake * odds * 100) / 100;
    const profit = Math.round((payout - stake) * 100) / 100;
    html += `${escapeHtml(tr('playReturnLine', { payout }))}<br/>`;
    html += `${escapeHtml(tr('playProfitLine', { profit }))}<br/>`;
    html += `<span class="tiny">${escapeHtml(tr('playStakeReturnNote'))}</span>`;
  } else {
    html += `<span class="tiny">${escapeHtml(tr('playNeedStake'))}</span>`;
  }
  el.innerHTML = html;
}

async function openPlayPanel() {
  const preview = await api.previewPlay();
  state.playPreview = preview;
  state.playPanelOpen = true;
  const panel = document.getElementById('play-panel');
  panel.classList.remove('hidden');
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
  document.querySelector('.nav-btn[data-view="coupon"]').classList.add('active');
  showView('coupon');
  const stakeInput = document.getElementById('play-stake');
  if (!stakeInput.value) stakeInput.value = '100';
  document.getElementById('play-msg').textContent = '';
  updatePlayPayout();
  stakeInput.focus();
}

function closePlayPanel() {
  state.playPanelOpen = false;
  document.getElementById('play-panel')?.classList.add('hidden');
}

function bindPlay() {
  document.getElementById('btn-play-coupon')?.addEventListener('click', () => openPlayPanel());
  document.getElementById('btn-history-play')?.addEventListener('click', () => openPlayPanel());
  document.getElementById('btn-cancel-play')?.addEventListener('click', () => closePlayPanel());
  document.getElementById('play-stake')?.addEventListener('input', () => updatePlayPayout());
  document.getElementById('btn-confirm-play')?.addEventListener('click', async () => {
    const msg = document.getElementById('play-msg');
    const stake = parseStakeInput(document.getElementById('play-stake')?.value);
    if (stake == null) {
      msg.textContent = tr('playNeedStake');
      msg.className = 'status-line err';
      return;
    }
    const res = await api.playHistory({ stake });
    if (!res.ok) {
      msg.textContent =
        res.error === 'no_playable_legs'
          ? tr('playNeedLegs')
          : res.error === 'invalid_stake'
            ? tr('playNeedStake')
            : tr('playError');
      msg.className = 'status-line err';
      return;
    }
    state.history = res.entries || [];
    state.historyStats = res.stats || null;
    document.getElementById('history-count').textContent = String(
      (state.history || []).filter((e) => e.status === 'open' || e.status === 'pending').length
    );
    msg.textContent = tr('playSaved');
    msg.className = 'status-line ok';
    // Prefer keep cart until kickoff auto-clear
    closePlayPanel();
  });
}

async function refreshHistory(doSettle) {
  const res = doSettle ? await api.settleHistory() : await api.listHistory();
  state.history = res.entries || [];
  state.historyStats = res.stats || null;
  const openN = (state.history || []).filter((e) => e.status === 'open' || e.status === 'pending').length;
  document.getElementById('history-count').textContent = String(openN);
  return res;
}

async function settleHistoryQuiet() {
  try {
    const res = await api.settleHistory();
    state.history = res.entries || [];
    state.historyStats = res.stats || null;
    const openN = (state.history || []).filter((e) => e.status === 'open' || e.status === 'pending').length;
    document.getElementById('history-count').textContent = String(openN);
    if (state.currentView === 'history' && res.changed) renderHistory();
  } catch (_) {
    /* ignore background settle errors */
  }
}

function bindHistory() {
  document.getElementById('btn-history-settle')?.addEventListener('click', async () => {
    await refreshHistory(true);
    renderHistory();
  });
  const syncFilters = () => {
    state.historyFilter.status = document.getElementById('history-filter-status')?.value || 'all';
    state.historyFilter.stakeMin = document.getElementById('history-filter-stake-min')?.value || '';
    state.historyFilter.stakeMax = document.getElementById('history-filter-stake-max')?.value || '';
    state.historyFilter.payoutMin = document.getElementById('history-filter-payout-min')?.value || '';
    renderHistory();
  };
  ['history-filter-status', 'history-filter-stake-min', 'history-filter-stake-max', 'history-filter-payout-min'].forEach(
    (id) => {
      document.getElementById(id)?.addEventListener('change', syncFilters);
      document.getElementById(id)?.addEventListener('input', syncFilters);
    }
  );
  document.getElementById('btn-history-filter-reset')?.addEventListener('click', () => {
    state.historyFilter = { status: 'all', stakeMin: '', stakeMax: '', payoutMin: '' };
    const st = document.getElementById('history-filter-status');
    if (st) st.value = 'all';
    const a = document.getElementById('history-filter-stake-min');
    if (a) a.value = '';
    const b = document.getElementById('history-filter-stake-max');
    if (b) b.value = '';
    const c = document.getElementById('history-filter-payout-min');
    if (c) c.value = '';
    renderHistory();
  });
}

function parseFilterNum(v) {
  if (v == null || String(v).trim() === '') return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function filteredHistoryEntries() {
  const f = state.historyFilter || {};
  const stakeMin = parseFilterNum(f.stakeMin);
  const stakeMax = parseFilterNum(f.stakeMax);
  const payoutMin = parseFilterNum(f.payoutMin);
  return (state.history || []).filter((entry) => {
    if (f.status && f.status !== 'all' && entry.status !== f.status) return false;
    if (stakeMin != null && Number(entry.stake) < stakeMin) return false;
    if (stakeMax != null && Number(entry.stake) > stakeMax) return false;
    if (payoutMin != null && Number(entry.potentialPayout) < payoutMin) return false;
    return true;
  });
}

function renderHistory() {
  renderTrustPanel();
  const list = document.getElementById('history-list');
  const countEl = document.getElementById('history-filter-count');
  list.innerHTML = '';
  if (!state.history.length) {
    if (countEl) countEl.textContent = '';
    list.innerHTML = `<div class="empty">${escapeHtml(tr('historyEmpty'))}</div>`;
    return;
  }
  const filtered = filteredHistoryEntries();
  if (countEl) {
    countEl.textContent = tr('historyFilterCount', {
      shown: filtered.length,
      total: state.history.length
    });
  }
  if (!filtered.length) {
    list.innerHTML = `<div class="empty">${escapeHtml(tr('historyFilterEmpty'))}</div>`;
    return;
  }
  for (const entry of filtered) {
    const card = document.createElement('div');
    const expanded = Boolean(state.historyExpanded[entry.id]);
    card.className = `history-entry${expanded ? '' : ' collapsed'}`;
    const when = formatKickoff(entry.createdAt);
    const risk = entry.riskLevel ? riskLabel(entry.riskLevel) : '—';
    const lost = (entry.legs || []).filter((l) => l.resultStatus === 'lost');
    const actualReturn =
      entry.status === 'won'
        ? entry.potentialPayout
        : entry.status === 'lost'
          ? 0
          : null;
    card.innerHTML = `
      <div class="history-entry-head">
        <div>
          <strong>${escapeHtml(when)}</strong>
          <span class="tiny muted"> · ${escapeHtml(tr('historyRisk', { n: risk }))}</span>
        </div>
        <div style="display:flex;gap:0.4rem;align-items:center">
          <button type="button" class="history-entry-toggle">${escapeHtml(
            expanded ? tr('historyDetailHide') : tr('historyDetail')
          )}</button>
          <span class="history-status ${escapeHtml(entry.status)}">${escapeHtml(statusLabel(entry.status))}</span>
        </div>
      </div>
      <div class="history-entry-meta">
        ${escapeHtml(tr('historyStake', { n: entry.stake }))} ·
        ${escapeHtml(tr('historyOdds', { n: entry.totalOdds }))} ·
        ${escapeHtml(tr('historyPayout', { n: entry.potentialPayout }))} ·
        ${escapeHtml(tr('historyProfit', { n: entry.potentialProfit }))}
        ${
          actualReturn != null
            ? `<br/>${escapeHtml(tr('historyActualPayout', { n: actualReturn }))}`
            : ''
        }
        ${entry.settledAt ? `<br/>${escapeHtml(tr('historySettledAt', { n: formatKickoff(entry.settledAt) }))}` : ''}
        ${entry.settleNote ? `<br/><span class="tiny">${escapeHtml(entry.settleNote)}</span>` : ''}
        ${
          entry.status === 'lost' && lost.length
            ? `<br/>${escapeHtml(tr('historyLostLegs'))}: ${escapeHtml(lost.map((l) => l.selection).join(', '))}`
            : ''
        }
      </div>
      <div class="history-detail">
        <div class="history-detail-grid">
          <div><span>${escapeHtml(tr('historyDetailStake'))}</span><br/><strong>${escapeHtml(
            String(entry.stake)
          )} TRY</strong></div>
          <div><span>${escapeHtml(tr('historyDetailOdds'))}</span><br/><strong>${escapeHtml(
            String(entry.totalOdds)
          )}</strong></div>
          <div><span>${escapeHtml(tr('historyDetailPayout'))}</span><br/><strong>${escapeHtml(
            String(entry.potentialPayout)
          )} TRY</strong></div>
          <div><span>${escapeHtml(tr('historyDetailProfit'))}</span><br/><strong>${escapeHtml(
            String(entry.potentialProfit)
          )} TRY</strong></div>
          <div><span>${escapeHtml(tr('historyDetailLegs'))}</span><br/><strong>${escapeHtml(
            String((entry.legs || []).length)
          )}</strong></div>
        </div>
        <div class="history-legs"></div>
        <div class="history-actions"></div>
      </div>
    `;
    card.querySelector('.history-entry-toggle')?.addEventListener('click', () => {
      state.historyExpanded[entry.id] = !state.historyExpanded[entry.id];
      renderHistory();
    });
    const legsEl = card.querySelector('.history-legs');
    for (const leg of entry.legs || []) {
      const row = document.createElement('div');
      row.className = 'history-leg';
      const score =
        leg.finalScore != null ? tr('historyFinalScore', { n: leg.finalScore }) : '';
      row.innerHTML = `
        <div class="leg-main">
          <div class="leg-sel">${escapeHtml(leg.matchLabel || '')}</div>
          <div class="leg-meta">${escapeHtml(leg.market)} — ${escapeHtml(leg.selection)} · @${escapeHtml(
            String(leg.cartOdds ?? '—')
          )}${score ? ` · ${escapeHtml(score)}` : ''}${
            leg.resultText ? ` · ${escapeHtml(leg.resultText)}` : ''
          }</div>
        </div>
        <span class="leg-pill ${escapeHtml(leg.resultStatus || 'pending')}">${escapeHtml(
          statusLabel(leg.resultStatus === 'unknown' ? 'pending' : leg.resultStatus || 'open')
        )}</span>
      `;
      legsEl.appendChild(row);
    }
    const actions = card.querySelector('.history-actions');
    if (entry.status === 'open' || entry.status === 'pending') {
      const note = document.createElement('input');
      note.type = 'text';
      note.placeholder = tr('historyManualNote');
      const wonBtn = document.createElement('button');
      wonBtn.className = 'btn primary';
      wonBtn.textContent = `${tr('historyManual')}: ${tr('historyManualWon')}`;
      const lostBtn = document.createElement('button');
      lostBtn.className = 'btn ghost danger';
      lostBtn.textContent = `${tr('historyManual')}: ${tr('historyManualLost')}`;
      wonBtn.addEventListener('click', async () => {
        const res = await api.manualSettleHistory({ id: entry.id, outcome: 'won', note: note.value });
        if (res.ok) {
          state.history = res.entries;
          state.historyStats = res.stats;
          renderHistory();
        }
      });
      lostBtn.addEventListener('click', async () => {
        const res = await api.manualSettleHistory({ id: entry.id, outcome: 'lost', note: note.value });
        if (res.ok) {
          state.history = res.entries;
          state.historyStats = res.stats;
          renderHistory();
        }
      });
      actions.appendChild(note);
      actions.appendChild(wonBtn);
      actions.appendChild(lostBtn);
    }
    list.appendChild(card);
  }
}

function renderTrustPanel() {
  const el = document.getElementById('history-trust');
  const stats = state.historyStats || {
    overall: { wins: 0, losses: 0, sample: 0, hitRate: null },
    byRisk: {},
    moderate: { wins: 0, sample: 0, hitRate: null, trustTone: 'empty', barValue: 0 }
  };
  const o = stats.overall;
  const m = stats.moderate || {};
  const tone = m.trustTone || 'empty';
  const barPct = Math.round((m.barValue || 0) * 100);
  const moderateRateTxt =
    m.sample > 0 ? formatPct(m.hitRate) : '—';
  let moderateNote = tr('historyModerateEmpty');
  if (m.sample > 0 && m.sample < 5) moderateNote = tr('historyModerateThin');
  else if (m.sample >= 5) {
    moderateNote = tr('historyModerateCurrent', {
      rate: moderateRateTxt,
      w: m.wins,
      n: m.sample
    });
  }

  const riskRows = [1, 2, 3, 4]
    .map((level) => {
      const r = (stats.byRisk && stats.byRisk[level]) || { wins: 0, losses: 0, sample: 0, hitRate: null };
      return `<div class="risk-stat"><div class="rk">${escapeHtml(riskLabel(level))}</div><div class="rv">${r.wins}–${r.losses} · ${escapeHtml(
        formatPct(r.hitRate)
      )} · n=${r.sample}</div></div>`;
    })
    .join('');

  el.innerHTML = `
    <div class="trust-card">
      <h3>${escapeHtml(tr('historyOverall'))}</h3>
      <div class="trust-meta">
        <strong>${escapeHtml(tr('historyWL', { w: o.wins, l: o.losses }))}</strong><br/>
        ${escapeHtml(tr('historyHitRate', { rate: formatPct(o.hitRate) }))}<br/>
        ${escapeHtml(tr('historySample', { n: o.sample }))}
      </div>
      <div style="margin-top:0.7rem">
        <div class="tiny muted" style="margin-bottom:0.35rem">${escapeHtml(tr('historyByRisk'))}</div>
        <div class="risk-stats">${riskRows}</div>
      </div>
    </div>
    <div class="trust-card">
      <h3>${escapeHtml(tr('historyModerateTitle'))}</h3>
      <div class="trust-meta">${escapeHtml(tr('historyModerateTarget'))}</div>
      <div class="trust-bar-wrap" title="7/10">
        <div class="trust-bar tone-${escapeHtml(tone)}" style="width:${barPct}%"></div>
      </div>
      <div class="trust-target">${escapeHtml(moderateNote)} · ${escapeHtml(tr('historySample', { n: m.sample || 0 }))}</div>
    </div>
  `;
}

function renderCoupon() {
  const list = document.getElementById('coupon-list');
  const summary = document.getElementById('coupon-summary');
  const banner = document.getElementById('cart-cleared-banner');
  const playPanel = document.getElementById('play-panel');
  list.innerHTML = '';
  if (state.cartClearedBanner) {
    banner.classList.remove('hidden');
    banner.textContent = tr('cartClearedStarted');
    state.cartClearedBanner = false;
  } else {
    banner.classList.add('hidden');
  }
  if (state.playPanelOpen) playPanel.classList.remove('hidden');
  else playPanel.classList.add('hidden');
  if (!state.coupon.length) {
    list.innerHTML = `<div class="empty">${escapeHtml(tr('cartEmpty'))}</div>`;
    summary.classList.add('hidden');
    return;
  }
  let combinedProb = 1;
  let combinedOdds = 1;
  for (const b of state.coupon) {
    const p = (b.probabilityRaw != null ? b.probabilityRaw : b.probability / 100) || 0;
    combinedProb *= p;
    const odd = Number(b.cartOdds != null ? b.cartOdds : b.oddsDisplay != null ? b.oddsDisplay : b.modelFairOdds) || 0;
    if (odd > 0) combinedOdds *= odd;
    const oddsLabel =
      b.oddsDisplay != null
        ? tr('bookOdds', { n: b.oddsDisplay })
        : tr('fairOdds', { n: b.modelFairOdds ?? '—' });
    const row = document.createElement('div');
    row.className = 'bet-row';
    row.innerHTML = `
      <div class="bet-main">
        <div class="market">${escapeHtml(b.matchLabel || '')}</div>
        <div class="selection">${escapeHtml(b.market)} — ${escapeHtml(b.selection)}</div>
        <div class="reason">${escapeHtml(b.reasoning || '')} · ${escapeHtml(formatKickoff(b.kickoff))}</div>
      </div>
      <div class="bet-stats">
        <div class="prob-label">${escapeHtml(tr('estProb'))}</div>
        <div class="prob">${b.probability}%</div>
        <div class="odds">${escapeHtml(oddsLabel)}</div>
      </div>
      <button class="btn ghost danger">${escapeHtml(tr('remove'))}</button>
    `;
    row.querySelector('button').addEventListener('click', async () => {
      await api.removeFromCoupon(b.id);
      await refreshCoupon();
      renderCoupon();
    });
    list.appendChild(row);
  }
  summary.classList.remove('hidden');
  const oddsRounded = combinedOdds > 0 ? Math.round(combinedOdds * 100) / 100 : '—';
  summary.innerHTML = `
    <strong>${state.coupon.length}</strong> ${state.locale === 'tr' ? 'seçim' : 'selections'}<br/>
    ${state.locale === 'tr' ? 'Naif birleşik olasılık' : 'Naive combined probability'} ≈ <strong>${(combinedProb * 100).toFixed(2)}%</strong><br/>
    ${state.locale === 'tr' ? 'Tahmini kombin oranı' : 'Estimated combo odds'} ≈ <strong>${oddsRounded}</strong><br/>
    <span class="tiny">${escapeHtml(tr('cartSuggestedNote'))}</span>
  `;
}

function bindCartProbFilter() {
  const sel = document.getElementById('cart-prob-filter');
  if (!sel) return;
  const sync = () => {
    const v = sel.value;
    if (v === 'safe') state.cartMinProb = 0.65;
    else if (v === 'moderate') state.cartMinProb = 0.52;
    else state.cartMinProb = null;
    persistPrefs({ cartMinProb: state.cartMinProb });
  };
  sel.value = state.cartMinProb == null ? 'off' : state.cartMinProb >= 0.64 ? 'safe' : 'moderate';
  sel.addEventListener('change', sync);
  sync();
}

async function refreshSetupKeyStatus() {
  const oddsMsg = document.getElementById('test-odds-msg');
  if (!oddsMsg) return;
  const hasOdds = Boolean(state.keys?.hasOddsApi || state.keys?.oddsApi);
  if (!hasOdds) {
    oddsMsg.textContent = tr('oddsKeyMissing');
    oddsMsg.className = 'status-line err';
    return;
  }
  try {
    const res = await api.testOddsApi();
    if (res?.ok) {
      oddsMsg.textContent = res.message || tr('oddsKeyOk');
      oddsMsg.className = 'status-line ok';
    } else {
      oddsMsg.textContent = res?.message || tr('oddsKeyMissing');
      oddsMsg.className = 'status-line err';
    }
  } catch (e) {
    oddsMsg.textContent = e.message || tr('oddsKeyMissing');
    oddsMsg.className = 'status-line err';
  }
}

function bindSetup() {
  document.getElementById('btn-save-keys').addEventListener('click', async () => {
    const highlightly = document.getElementById('key-highlightly').value.trim();
    const oddsApi = document.getElementById('key-odds').value.trim();
    const pandascore = document.getElementById('key-pandascore').value.trim();
    await api.saveKeys({ highlightly, oddsApi, pandascore });
    await refreshMeta();
    applyStaticI18n();
    renderCapabilities();
    await refreshSetupKeyStatus();
    state.sport = null;
    state.country = null;
    state.league = null;
    renderSportGrid();
    showPanel('sport');
    const msg = document.getElementById('keys-saved');
    msg.textContent = tr('keysSaved');
    msg.className = 'status-line ok';
  });
  document.getElementById('btn-test-highlightly').addEventListener('click', async () => {
    const highlightly = document.getElementById('key-highlightly').value.trim();
    if (highlightly) await api.saveKeys({ highlightly });
    const res = await api.testHighlightly();
    const el = document.getElementById('test-highlightly-msg');
    el.textContent = res.message;
    el.className = `status-line ${res.ok ? 'ok' : 'err'}`;
  });
  document.getElementById('btn-test-odds').addEventListener('click', async () => {
    const oddsApi = document.getElementById('key-odds').value.trim();
    if (oddsApi) await api.saveKeys({ oddsApi });
    const res = await api.testOddsApi();
    const el = document.getElementById('test-odds-msg');
    el.textContent = res.message;
    el.className = `status-line ${res.ok ? 'ok' : 'err'}`;
  });
  document.getElementById('btn-test-pandascore').addEventListener('click', async () => {
    const pandascore = document.getElementById('key-pandascore').value.trim();
    if (pandascore) await api.saveKeys({ pandascore });
    const res = await api.testPandascore();
    const el = document.getElementById('test-pandascore-msg');
    el.textContent = res.message;
    el.className = `status-line ${res.ok ? 'ok' : 'err'}`;
  });
  document.querySelectorAll('.ext').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      api.openExternal(a.dataset.url);
    });
  });
  document.getElementById('btn-clear-coupon').addEventListener('click', async () => {
    await api.clearCoupon();
    await refreshCoupon();
    renderCoupon();
  });
}

function fillSetupForm() {
  document.getElementById('key-highlightly').value = state.keys?.highlightly || '';
  document.getElementById('key-odds').value = state.keys?.oddsApi || '';
  document.getElementById('key-pandascore').value = state.keys?.pandascore || '';
}

function bindProfile() {
  document.getElementById('btn-save-profile').addEventListener('click', async () => {
    const displayName = document.getElementById('profile-name').value.trim() || 'Analyst';
    const homeCountry = document.getElementById('profile-country').value.trim() || 'Turkey';
    const themeSel = document.getElementById('profile-theme');
    if (themeSel) {
      const next = await api.setTheme(themeSel.value);
      applyTheme(next);
    }
    state.profile = await api.saveProfile({ displayName, homeCountry });
    renderProfileChip();
    renderAppVersion();
    const msg = document.getElementById('profile-saved');
    msg.textContent = tr('profileSaved');
    msg.className = 'status-line ok';
  });
  document.getElementById('profile-theme')?.addEventListener('change', async (e) => {
    const next = await api.setTheme(e.target.value);
    applyTheme(next);
  });
}

function fillProfileForm() {
  document.getElementById('profile-name').value = state.profile?.displayName || '';
  document.getElementById('profile-country').value = state.profile?.homeCountry || '';
  const themeSel = document.getElementById('profile-theme');
  if (themeSel) themeSel.value = state.theme || 'original';
  renderAppVersion();
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function bindTicker() {
  document.getElementById('btn-ticker-refresh')?.addEventListener('click', () => loadTicker(true));
  if (state.tickerTimer) clearInterval(state.tickerTimer);
  state.tickerTimer = setInterval(() => loadTicker(false), 90 * 1000);
}

async function loadTicker(force) {
  const track = document.getElementById('live-ticker-track');
  if (!track) return;
  if (force) {
    track.classList.add('is-empty');
    track.innerHTML = `<span class="live-ticker-empty">${escapeHtml(tr('tickerLoading'))}</span>`;
  }
  try {
    const res = await api.getLiveTicker({ dayOffset: state.dayOffset });
    state.tickerItems = res?.items || [];
    renderTicker(res);
  } catch (e) {
    track.classList.add('is-empty');
    track.innerHTML = `<span class="live-ticker-empty">${escapeHtml(e.message || String(e))}</span>`;
  }
}

function renderTicker(res) {
  const track = document.getElementById('live-ticker-track');
  if (!track) return;
  const items = res?.items || state.tickerItems || [];
  if (!items.length) {
    track.classList.add('is-empty');
    track.innerHTML = `<span class="live-ticker-empty">${escapeHtml(
      res?.emptyNote || tr('tickerEmpty')
    )}</span>`;
    return;
  }
  track.classList.remove('is-empty');
  // Duplicate for seamless marquee loop
  const renderChip = (item) => {
    const odds =
      item.oddsLabel != null
        ? `<span class="t-odds">${escapeHtml(item.oddsLabel)}</span>`
        : `<span class="t-no-odds">${escapeHtml(tr('tickerNoOdds'))}</span>`;
    const status = item.live
      ? `<span class="t-live">${escapeHtml(item.statusLabel || 'LIVE')}</span>`
      : `<span class="t-up">${escapeHtml(item.statusLabel || 'UP')}</span>`;
    return `<button type="button" class="ticker-chip" title="${escapeHtml(
      tr('tickerClickHint')
    )}" data-ticker-id="${escapeHtml(String(item.id))}">
      ${status}
      <span class="t-meta">${escapeHtml(item.leagueName || '')}</span>
      <span class="t-match">${escapeHtml(item.home)} – ${escapeHtml(item.away)}</span>
      <span class="t-meta">${escapeHtml(item.kickoffLabel || '')}</span>
      ${odds}
    </button>`;
  };
  const html = items.map(renderChip).join('') + items.map(renderChip).join('');
  track.innerHTML = html;
  track.querySelectorAll('.ticker-chip').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-ticker-id');
      const item = items.find((x) => String(x.id) === String(id));
      if (item) await openAnalyzeFromTicker(item);
    });
  });
}

async function openAnalyzeFromTicker(item) {
  try {
    const resolved = await api.resolveTickerItem(item);
    if (!resolved?.match) return;
    const match = resolved.match;
    // Resolve league / sport / country from catalog so analyze back-nav works
    for (const sport of state.catalog?.sports || []) {
      for (const country of sport.countries || []) {
        const league = (country.leagues || []).find((l) => l.id === match.leagueId);
        if (league) {
          state.sport = sport;
          state.country = country;
          state.league = league;
        }
      }
    }
    if (!state.league && resolved.league) {
      state.league = { ...resolved.league, name: match.leagueName || resolved.league.name };
    }
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
    document.querySelector('.nav-btn[data-view="flow"]')?.classList.add('active');
    showView('flow');
    state.selectedMatch = match;
    state.riskLevel = 1;
    showPanel('analyze');
    document.getElementById('analyze-title').textContent = `${match.home} vs ${match.away}`;
    document.getElementById('analyze-sub').textContent = `${match.leagueName || state.league?.name || ''} · ${formatKickoff(
      match.kickoff
    )}`;
    renderRiskScale();
    await runAnalysis();
  } catch (e) {
    console.error('ticker analyze failed', e);
  }
}

init().catch((e) => {
  document.body.innerHTML = `<pre style="color:#c44b4b;padding:2rem">${escapeHtml(e.stack || e.message || e)}</pre>`;
});
