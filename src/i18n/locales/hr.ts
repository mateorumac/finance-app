import type { Translations } from './en';

// ─── Croatian ─────────────────────────────────────────────────────────────────
//
// Typed against `Translations` (derived from en.ts) so TypeScript will error
// if any key is missing or a key is added to en.ts without a HR counterpart.

export const hr: Translations = {
  welcome: {
    subtitle: 'Financijska jasnoća za velike životne odluke',
    jobTitle: 'Mogu li si priuštiti dati otkaz?',
    jobDesc: 'Saznajte točno koliko se dugo možete financijski održati',
    citiesTitle: 'Što ako se preselim u drugi grad?',
    citiesDesc: 'Usporedite scenarije i razumijte pravi utjecaj',
    businessTitle: 'Trebam li pokrenuti dodatni posao?',
    businessDesc: 'Modelirajte različite izvore prihoda i vidite sigurnosnu marginu',
    valueProp1: 'Bez povezivanja s bankom. Bez složenih proračuna.',
    valueProp2: 'Samo iskreni brojevi koji vam pomažu donijeti odluku.',
    cta: 'Započni',
    privacy: 'Osmišljeno da vam pomogne razmišljati jasno.',
  },

  auth: {
    // ── Mode titles & subtitles ──────────────────────────────────────────────
    loginTitle: 'Dobrodošao natrag',
    loginSubtitle: 'Nastavi tamo gdje si stao',
    signupTitle: 'Stvori račun',
    signupSubtitle: 'Počni planirati svoju financijsku budućnost',
    magicTitle: 'Prijava bez lozinke',
    magicSubtitle: 'Poslat ćemo ti poveznicu za prijavu.',

    // ── Form fields ──────────────────────────────────────────────────────────
    emailLabel: 'Email',
    passwordLabel: 'Lozinka',
    passwordEnter: 'Upiši lozinku',
    passwordCreate: 'Odaberi lozinku',
    passwordHint: 'Koristi najmanje 6 znakova, uključujući 1 veliko slovo i 1 broj.',
    passwordError: 'Lozinka mora imati najmanje 6 znakova, jedno veliko slovo i jedan broj.',
    invalidCredentials: 'Pogrešan email ili lozinka. Pokušaj ponovo.',

    // ── Submit buttons ───────────────────────────────────────────────────────
    submitLogin: 'Prijavi se',
    submitSignup: 'Stvori račun',
    submitMagic: 'Pošalji link',
    submitting: 'Trenutak…',
    submittingMagic: 'Šaljem…',

    // ── Secondary actions ────────────────────────────────────────────────────
    magicLinkBtn: 'Prijavi se bez lozinke',
    usePasswordPre: 'Ipak preferiraš lozinku?',

    // ── Mode toggles ─────────────────────────────────────────────────────────
    noAccountPre: 'Nemaš račun?',
    signUp: 'Registriraj se',
    haveAccountPre: 'Već imaš račun?',
    signIn: 'Prijavi se',

    // ── OAuth ────────────────────────────────────────────────────────────────
    or: 'ili',
    continueGoogle: 'Nastavi s Googleom',

    // ── Bottom note ──────────────────────────────────────────────────────────
    privacyNote: 'Tvoji podaci su sigurno pohranjeni i dostupni samo tebi.',

    // ── Magic link sent state ────────────────────────────────────────────────
    magicSentTitle: 'Provjeri inbox',
    magicSentPre: 'Poslali smo link za prijavu na adresu',
    magicSentPost: 'Klikni na njega za nastavak.',
    backToSignIn: 'Natrag na prijavu',

    // ── Signup pending (email confirmation required) ──────────────────────────
    signupPendingTitle: 'Potvrdi email',
    signupPendingPre: 'Poslali smo potvrdni link na adresu',
    signupPendingPost: 'Klikni na njega kako bismo aktivirali tvoj račun.',
  },

  // ─── Onboarding ───────────────────────────────────────────────────────────────
  onboarding: {
    // ── Progress indicator ────────────────────────────────────────────────────
    stepProgress: 'Korak {step} od {total}',
    goBack: 'Natrag',

    // ── Step 1: Language ──────────────────────────────────────────────────────
    languageTitle: 'Odaberi jezik',
    languageSubtitle: 'Uvijek možeš promijeniti.',

    // ── Step 2: Currency ──────────────────────────────────────────────────────
    currencyTitle: 'Odaberi valutu',
    currencySubtitle: 'Utječe samo na prikaz iznosa.',

    // ── Step 3: Name ──────────────────────────────────────────────────────────
    nameTitle: 'Kako da te zovemo?',
    nameSubtitle: 'Vidljivo samo tebi.',
    namePlaceholder: 'Tvoje ime',

    // ── Actions ───────────────────────────────────────────────────────────────
    continue: 'Nastavi',
    finish: 'Počni koristiti Easeful',
    submitting: 'Postavljam…',
    skip: 'Preskoči za sad',
  },

  // ─── Currencies ───────────────────────────────────────────────────────────────

  currencies: {
    EUR: 'Euro (€)',
    USD: 'Američki dolar ($)',
    GBP: 'Britanska funta (£)',
    CHF: 'Švicarski franak (CHF)',
    JPY: 'Japanski jen (¥)',
    CAD: 'Kanadski dolar (CA$)',
    AUD: 'Australski dolar (A$)',
    SEK: 'Švedska kruna (SEK)',
    NOK: 'Norveška kruna (NOK)',
    DKK: 'Danska kruna (DKK)',
    PLN: 'Poljski zlot (zł)',
    CZK: 'Češka kruna (Kč)',
    HUF: 'Mađarska forinta (Ft)',
    RON: 'Rumunjski lej (lei)',
  },

  // ─── Export modal ─────────────────────────────────────────────────────────────
  export: {
    // ── Loader ────────────────────────────────────────────────────────────────
    loaderPreparing: 'Pripremam tvoj sažetak odluke…',
    loaderFinalizing: 'Dovršavam izvještaj…',

    // ── Modal header ──────────────────────────────────────────────────────────
    title: 'Izvezi sažetak odluke',
    subtitle: 'Odaberi što želiš uključiti.',

    // ── Section checkboxes ────────────────────────────────────────────────────
    snapshot: 'Moja trenutna situacija',
    scenariosGroup: 'Scenariji',
    scenarioComparison: 'Usporedba scenarija',
    outcomes: 'Raspon ishoda',
    timeline: 'Vremenski prikaz rizika',
    whatIfs: 'Što mora poći po planu',
    zone: 'Sažetak zone',

    // ── Appearance ────────────────────────────────────────────────────────────
    appearance: 'Izgled',
    darkLabel: 'Tamni (stil aplikacije)',
    darkHint: 'Preporučeno',
    lightLabel: 'Svijetli (za ispis)',
    lightHint: 'Bolje za ispis i štednju tinte.',

    // ── Actions ───────────────────────────────────────────────────────────────
    cancel: 'Odustani',
    generate: 'Izvezi',
    generating: 'Generiram…',
  },

  // ─── History page ─────────────────────────────────────────────────────────────
  history: {
    // ── Empty state ────────────────────────────────────────────────────────────
    emptyTitle: 'Još nema povijesti',
    emptyDesc: 'Stvori svoje prvo financijsko stanje za početak.',
    emptyBtn: 'Stvori stanje',

    // ── Page header ───────────────────────────────────────────────────────────
    pageTitle: 'Povijest',
    pageSubtitle: 'Tvoja financijska stanja i scenariji.',

    // ── Card labels ───────────────────────────────────────────────────────────
    activeBadge: 'Aktivno',
    activeHint: 'Svi scenariji temelje se na ovom stanju',
    avgIncome: 'Prosj. mjesečni prihodi',
    savings: 'Štednja',
    scenariosLabel: 'Scenariji',
    noScenarios: 'Još nema scenarija',

    // ── Aria labels ───────────────────────────────────────────────────────────
    compareAriaLabel: 'Usporedi scenarij',
    deleteScenarioAriaLabel: 'Obriši scenarij',
    menuAriaLabel: 'Opcije stanja',

    // ── Context menu ──────────────────────────────────────────────────────────
    menuRename: 'Preimenuj',
    menuSetActive: 'Postavi kao aktivno',
    menuDelete: 'Obriši',

    // ── Hints ─────────────────────────────────────────────────────────────────
    sparseHint: 'Stvori novo stanje kad se nešto promijeni u tvojim prihodima, troškovima ili planovima.',
    createBtn: 'Stvori novo stanje',
    createBtnUpgrade: 'Nadogradi za više snimki',

    // ── Zone badge labels ──────────────────────────────────────────────────────
    zoneSafe: 'Sigurno',
    zoneCaution: 'Oprez',
    zoneStress: 'Stres',
    zoneCritical: 'Kritično',

    // ── Delta hints (comparing consecutive snapshots) ─────────────────────────
    deltaZoneImproved: 'Tvoja financijska zona poboljšala se od zadnjeg stanja',
    deltaZoneDeclined: 'Tvoja financijska zona pogoršala se od zadnjeg stanja',
    deltaDebtIncreased: 'Dug ti se povećao od zadnjeg stanja',
    deltaDebtDecreased: 'Dug ti se smanjio od zadnjeg stanja',
    deltaSavingsIncreased: 'Štednja ti se povećala od zadnjeg stanja',
    deltaSavingsDecreased: 'Štednja ti se smanjila od zadnjeg stanja',

    // ── Delete confirmation modal ──────────────────────────────────────────────
    deleteSnapshotTitle: 'Obrisati stanje?',
    deleteSnapshotMsg: 'Ovo će ukloniti stanje i sve njegove scenarije. Ova radnja se ne može poništiti.',
    deleteScenarioTitle: 'Obrisati scenarij?',
    deleteScenarioMsg: 'Ovaj scenarij bit će trajno uklonjen. Ova radnja se ne može poništiti.',
    deleteConfirm: 'Obriši',
    deleteCancel: 'Odustani',

    // ── Rename snapshot modal ─────────────────────────────────────────────────
    renameTitle: 'Preimenuj stanje',
    renameLabel: 'Naziv stanja',
    renameCancel: 'Odustani',
    renameSave: 'Spremi',

    // ── Rename scenario modal ─────────────────────────────────────────────────
    renameScenarioTitle: 'Preimenuj scenarij',
    renameScenarioLabel: 'Naziv scenarija',
    renameScenarioAriaLabel: 'Preimenuj scenarij',
  },

  // ─── PDF content (DarkReport in-PDF strings) ──────────────────────────────────
  pdf: {
    // ── Cover ─────────────────────────────────────────────────────────────────
    decisionReport: 'Izvješće o odluci',
    decisionSummary: 'Sažetak odluke',
    tagline: 'Jasan pregled tvoje financijske pozicije i predviđenih ishoda.',
    financialZone: 'Financijska zona',
    runway: 'Trajanje',
    netMonthly: 'Neto mj.',
    basedOnSnapshot: 'Temelji se na stanju',
    monthlyIncome: 'Mjesečni prihodi',
    monthlyExpenses: 'Mjesečni troškovi',
    liquidAssets: 'Likvidna imovina',
    totalDebt: 'Ukupni dug',
    none: 'Nema',
    indefinite: 'Neograničeno',
    runwaySuffix: 'trajanja',
    monthUnit: 'mj.',

    // ── Cash flow labels ──────────────────────────────────────────────────────
    monthlySurplus: 'Mjesečni višak',
    monthlyDeficit: 'Mjesečni manjak',

    // ── Stability snapshot (scenario card) ────────────────────────────────────
    riskCritical: 'Razina rizika: Kritično',
    savingsDepletion: 'Štednja: aktivno praznjenje',
    riskHigh: 'Razina rizika: Visoka',
    savingsDeclining: 'Trend štednje: Opadajući',
    riskModerate: 'Razina rizika: Umjerena',
    savingsStable: 'Trend štednje: Stabilan',
    comfortBuffer: 'Sigurnosna rezerva: {n} mj.',

    // ── Scenario insights ─────────────────────────────────────────────────────
    insightSafeLongTerm: 'Ovaj put podupire dugoročnu financijsku stabilnost.',
    insightSafePositiveCF: 'Pozitivan novčani tok pozicionira ovaj scenarij za trajnu stabilnost.',
    insightSafeAssets: 'Imovinska rezerva podupire ovaj put kroz predviđeno razdoblje.',
    insightCautionBuffer: 'Izgradnja rezerve sada smanjit će dugoročnu financijsku izloženost.',
    insightCautionReserve: 'Jača rezerva učvrstila bi otpornost ovog scenarija.',
    insightStressNegCF: 'Negativan novčani tok zahtijeva prilagodbu kako bi se sačuvalo preostalo trajanje.',
    insightStressRunway: 'Ograničeno trajanje zahtijeva rano planiranje za proširivanje dostupnih opcija.',
    insightCritical: 'Potrebna je hitna stabilizacija.',

    // ── Scenarios page ────────────────────────────────────────────────────────
    scenariosTitle: 'Scenariji',
    scenariosSubtitle: 'Ovi scenariji prikazuju kako različite odluke utječu na tvoje financijsko trajanje.',

    // ── Comparison page ───────────────────────────────────────────────────────
    comparisonSectionName: 'Usporedba',
    comparisonTitle: 'Usporedba scenarija',
    comparisonSubtitle: 'Kako se ova dva puta razlikuju u financijskoj strukturi i ishodu.',
    runwayEqual: 'Jednako',
    runwayBothUnlimited: 'Oba neograničena',
    runwayApproxEqual: '≈ Jednako',
    runwaySimilar: 'Slično trajanje',
    cfApproxEqual: '≈ Jednako',
    cfSimilarFlow: 'Sličan mjesečni tok',
    bothScenarios: 'Oba scenarija',
    vsZone: 'nasuprot {zone}',
    runwayAdvantage: 'Prednost trajanja',
    monthlyAdvantage: 'Mjesečna prednost',
    financialZoneMetric: 'Financijska zona',
    bufferStrength: 'Snaga rezerve',
    monthlyPosition: 'Mjesečna pozicija',
    deltaFromBaseline: 'Razlika od baze',
    financialZoneFallback: 'Financijska zona',
    structuralConsequence: 'Strukturna posljedica',

    // ── Comparison conclusion templates ───────────────────────────────────────
    conclusionBetterZone: '{betterSubject} zadržava {betterZone} financijsku poziciju. {worseSubject} stavlja te u {worseZone} financijsku zonu, drugačiji razred rizika koji mijenja tvoje mogućnosti u nadolazećim mjesecima.',
    conclusionBothIndefinite: 'Oba puta su neograničeno održiva. {strongerSubject} nosi jaču mjesečnu rezervu, prednost koja se tiho, ali dosljedno gomila kroz vrijeme.',
    conclusionAIndefinite: '{aSubject} se neograničeno samostalno održava. {bSubject} pruža otprilike {runway} trajanja, definirani horizont koji ograničava dugoročnu fleksibilnost.',
    conclusionBIndefinite: '{bSubject} se neograničeno samostalno održava. {aSubject} pruža otprilike {runway} trajanja, definirani horizont koji ograničava dugoročnu fleksibilnost.',
    conclusionSimilarRunway: 'Oba scenarija ostavljaju te s gotovo jednakim trajanjem. Prava razlika je u mjesečnom novčanom toku, razlika od {cashDiff} koja se kroz vrijeme kreće u jednom ili drugom smjeru.',
    conclusionLonger: '{longerSubject} produžuje tvoju financijsku stabilnost za otprilike {diff}. To predstavlja znatno širi horizont planiranja, više vremena za prilagodbu ako se okolnosti promijene.',

    // ── Zone labels (shown in PDF badges and metric values) ───────────────────
    zoneLabelSafe: 'SIGURNO',
    zoneLabelCaution: 'OPREZ',
    zoneLabelStress: 'STRES',
    zoneLabelCritical: 'KRITIČNO',

    // ── Zone forms used inline in conclusion sentences (accusative) ───────────
    zoneInSentenceSafe: 'sigurnu',
    zoneInSentenceCaution: 'opreznu',
    zoneInSentenceStress: 'stresnu',
    zoneInSentenceCritical: 'kritičnu',

    // ── Zone explanations (in-PDF prose) ─────────────────────────────────────
    zoneExplanationSafe: 'Tvoja financijska situacija je stabilna. Imaš dovoljno trajanja i pozitivan ili neutralan novčani tok za udobno održavanje ovog puta.',
    zoneExplanationCaution: 'Imaš nešto vremena, ali vrijedi pomno pratiti situaciju. Razmisli o izgradnji rezerve ili prilagodbi potrošnje ako je moguće.',
    zoneExplanationStress: 'Tvoje trajanje je ograničeno. To je signal za pažljivo planiranje i razmatranje prilagodbi što je prije moguće.',
    zoneExplanationCritical: 'Tvoje financijsko trajanje je vrlo kratko. Možda je potrebna hitna pažnja kako bi se izbjeglo ostajanje bez sredstava.',

    // ── Outcomes page ─────────────────────────────────────────────────────────
    outcomesTitle: 'Raspon ishoda',
    outcomesSubtitle: 'Svaki scenarij prikazuje kako se predviđeno trajanje mijenja između optimističnih, realnih i konzervativnih uvjeta.',
    outcomeSpread: 'Raspon',
    outcomeIndefinite: 'Neograničeno',
    outcomeNone: 'Nema',
    outcomeBestCase: 'Optimistično',
    outcomeRealistic: 'Realno',
    outcomeWorstCase: 'Pesimistično',
    outcomeIdentical: 'Optimistični i pesimistični slučaj su identični pri trenutnim pretpostavkama.',

    // ── Outcome interpretations ───────────────────────────────────────────────
    interpIndefinite: 'Neograničeno održivo u realnim uvjetima.',
    interpConservativeStable: 'Stabilno čak i u konzervativnim pretpostavkama.',
    interpLowVolatility: 'Niska volatilnost u projekcijama. Ishodi su grupirao blisko.',
    interpSafeModerate: 'Stabilno s umjerenim uzlaznm potencijalom. Negativni ishodi su dobro ograničeni.',
    interpSafeStrong: 'Snažan uzlazni potencijal s upravljivom izloženošću prema dolje.',
    interpCautionModerate: 'Umjerena varijabilnost. Margina sigurnosne rezerve zaslužuje stalnu pažnju.',
    interpCautionWide: 'Širok raspon ishoda. Fleksibilnost planiranja postaje ključna prednost.',
    interpStressModerate: 'Primjetna izloženost prema dolje. Sigurnosna rezerva je ograničena pod pritiskom.',
    interpStressHigh: 'Visok rizik negativnih ishoda s ograničenom marginom oporavka.',
    interpCritical: 'Ekstremni raspon ishoda. Odmah se preporučuje posebna pažnja pri planiranju.',

    // ── Timeline page ─────────────────────────────────────────────────────────
    timelineTitle: 'Vremenski rizik',
    timelineIntro: 'Ključne financijske prekretnice na temelju tvoje trenutne putanje i pretpostavki scenarija.',
    timelineEmpty: 'Nema prekretnica za ovaj scenarij.',

    // ── What Needs to Go Right / Resilience ──────────────────────────────────
    resilienceChecksTitle: 'Provjere otpornosti',
    whatNeedsTitle: 'Što mora funkcionirati',
    resilienceIntro: 'Provjere koje ti pomažu održati trenutno financijsko zdravlje.',
    whatNeedsIntro: 'Ključni uvjeti koji moraju biti ispunjeni da ovaj scenarij funkcionira kako je planirano.',

    // ── Combined Insights page ────────────────────────────────────────────────
    insightsSectionName: 'Uvidi',
    financialPositionTitle: 'Financijska pozicija',
    financialPositionSubtitle: 'Jasan pregled tvoje financijske stabilnosti i dugoročne fleksibilnosti.',

    // ── Timeline + Zone combined page ─────────────────────────────────────────
    riskOverviewSectionName: 'Pregled rizika',

    // ── Zone Summary page ─────────────────────────────────────────────────────
    zoneSummarySectionName: 'Sažetak zone',
    zoneSummaryTitle: 'Sažetak zone',
  },

  // ─── Snapshot page ────────────────────────────────────────────────────────────
  snapshot: {
    // ── Page headers ──────────────────────────────────────────────────────────
    pageTitle: 'Tvoje financijsko stanje',
    pageSubtitleCreate: 'Napravi pregled svog trenutnog financijskog stanja.',

    // ── Home view (existing snapshot) ─────────────────────────────────────────
    pageTitleView: 'Tvoje trenutno stanje',
    pageSubtitleView: 'Tvoja financijska osnova prije bilo kakve odluke',
    lastUpdated: 'Ažurirano {when}',
    lastUpdatedToday: 'danas',
    lastUpdatedYesterday: 'jučer',
    lastUpdatedDaysAgo: 'prije {n} dana',
    netMonthly: 'Neto mjesečno',
    insightStable: 'Tvoji prihodi pokrivaju troškove bez problema',
    insightCaution: 'Troškovi su blizu tvojih prihoda',
    insightStress: 'Troškovi su pritisak na tvoje financijsko trajanje',
    insightNegative: 'Tvoji troškovi trenutno premašuju prihode',
    exploreTitle: 'Što želiš istražiti?',
    exploreQuitJob: 'Dati otkaz',
    exploreSideIncome: 'Dodati dodatne prihode',
    exploreReduceExpenses: 'Smanjiti troškove',
    exploreScenarios: 'Istraži scenarije',
    updateSnapshot: 'Ažuriraj stanje',

    // ── Snapshot view card ────────────────────────────────────────────────────
    createdOn: 'Kreirano',
    labelIncome: 'Prihodi',
    labelExpenses: 'Troškovi',
    labelSavings: 'Štednja',
    labelDebt: 'Dug',
    noDebt: 'Nema',
    createNew: 'Novo stanje',
    viewScenarios: 'Pregledaj scenarije',
    seeHistory: 'Pogledaj prošle scenarije',

    // ── Locked snapshot state ──────────────────────────────────────────────────
    lockedBadge: 'Zaključana snimka',
    lockedHint: 'Stvoreno tijekom Pro pretplate',
    lockedModalTitle: 'Ova snimka je zaključana',
    lockedModalBody: 'Ova snimka je stvorena dok ste imali Pro pretplatu. Nadogradite na Pro za pristup i mogućnost prebacivanja.',
    lockedModalUpgrade: 'Nadogradi na Pro',
    lockedModalDelete: 'Izbriši snimku',
    lockedModalCancel: 'Odustani',

    // ── Wizard step titles ────────────────────────────────────────────────────
    stepIncome: 'Prihodi',
    stepExpenses: 'Troškovi',
    stepDebts: 'Dugovi i štednja',
    stepSummary: 'Pregled',

    // ── Wizard navigation & name input ────────────────────────────────────────
    back: 'Natrag',
    next: 'Dalje',
    review: 'Pregledaj',
    saveBtn: 'Spremi i nastavi',
    savingBtn: 'Sprema se...',
    nameLabel: 'Naziv stanja',
    namePlaceholder: 'Daj naziv ovom stanju (nije obavezno)',
    nameHint: 'npr. "trenutna situacija", "prije otkaza", "nakon povišice"',
    autoName: 'Stanje',

    // ── Income step ───────────────────────────────────────────────────────────
    incomeIntro: 'Krenimo s prihodima. Unesi raspon ako se tvoji prihodi mijenjaju, ili koristi točan iznos.',
    primaryIncome: 'Osnovna plaća',
    primaryIncomeHelp: 'Redovna plaća ili glavni izvor prihoda (neto)',
    sideIncome: 'Dodatni prihodi',
    sideIncomeHelp: 'Freelance, najam, dividende i slično.',
    optional: 'Nije obavezno',

    // ── Expenses step ─────────────────────────────────────────────────────────
    expensesIntro: 'Sada pogledajmo tvoje mjesečne troškove. Raspon pomaže obuhvatiti varijabilne mjesece.',
    fixedCosts: 'Fiksni troškovi',
    fixedCostsHelp: 'Najam, režije, osiguranje, pretplate – troškovi koji se ne mijenjaju',
    variableCosts: 'Varijabilni troškovi',
    variableCostsHelp: 'Hrana, prijevoz, zabava – troškovi koji se mijenjaju iz mjeseca u mjesec',

    // ── Debts & Investments step ──────────────────────────────────────────────
    debtsIntro: 'Ovaj korak nije obavezan. Dodaj štednju i dugove za potpuniju sliku svog financijskog prostora.',
    savingsSection: 'Štednja i ulaganja',
    liquidSavings: 'Likvidna štednja',
    liquidSavingsHelp: 'Gotovina i lako dostupna sredstva',
    investments: 'Ulaganja',
    investmentsHelp: 'Dionice, mirovinski fondovi (mogu imati penale za prijevremeno podizanje)',
    debtsSection: 'Dugovi',
    totalDebt: 'Ukupni dug',
    totalDebtHelp: 'Kreditne kartice, osobni zajmovi (bez hipoteke)',
    monthlyDebtPayment: 'Mjesečne otplate duga',
    monthlyDebtPaymentHelp: 'Minimalni obavezni mjesečni iznosi',

    // ── Summary step ──────────────────────────────────────────────────────────
    summaryIntro: 'Sve je ovdje, prihodi, troškovi i tvoj balans.',
    monthlyIncome: 'Mjesečni prihodi',
    primaryLabel: 'Osnovna',
    averageTotal: 'Prosjek',
    monthlyExpenses: 'Mjesečni troškovi',
    debtPayments: 'Otplate duga',
    monthlyBalance: 'Mjesečni balans',
    surplus: 'Višak',
    deficit: 'Manjak',
    assetsDebts: 'Imovina i dugovi',
    netPosition: 'Neto pozicija',
    financialRunway: 'Trajanje',
    runwayLabel: 'prije nego štednja nestane',
    runwayYears: '{n} god.',
    runwayMonths: '{n} mj.',

    // ── Monthly check-in comparison banner ────────────────────────────────────
    comparedToLast: 'U odnosu na prethodno stanje',
    checkInPositive: 'U boljoj si financijskoj poziciji',
    checkInNeutral: 'Bez promjene',
    checkInNegative: 'Tvoja financijska situacija se pogoršala',
    cashFlow: 'Novčani tok',
    checkInRunwayLabel: 'Trajanje',
    zoneLabel: 'Zona',
    checkInPerMonth: '/ mjesec',
    checkInMonths: 'mj.',
    rwStable: 'Stabilno',
    rwLonger: 'Duže',
    rwShorter: 'Kraće',
    zoneSafe: 'Sigurna',
    zoneStretch: 'Napeta',
    zoneStress: 'Stresna',
    checkInCfUp: 'štediš više nego prije',
    checkInCfDown: 'trošiš više nego prije',
    checkInRwUp: 'duže trajanje štednje',
    checkInRwDown: 'kraće trajanje štednje',
    checkInRwInfinite: 'potpuno pokriveno',
    checkInRwLost: 'štednja sada ograničena',
  },

  // ─── Shared UI component strings ──────────────────────────────────────────────
  ui: {
    // ── RangeSlider / SingleSlider ────────────────────────────────────────────
    sliderRange: 'Raspon',
    sliderExact: 'Točno',
    sliderMin: 'Min',
    sliderMax: 'Maks',
    sliderValue: 'Iznos',
    sliderAriaMin: '{label} – minimum',
    sliderAriaMax: '{label} – maksimum',
    sliderAriaExact: '{label}',
    // ── Step indicator ────────────────────────────────────────────────────────
    stepProgress: 'Korak {step} od {total}',
    stepAriaLabel: 'Korak {step}',
  },

  // ─── Scenarios page ───────────────────────────────────────────────────────────
  scenarios: {
    noSnapshotTitle: 'Stanje nije pronađeno',
    noSnapshotDesc: 'Najprije kreiraj financijsko stanje kako bi mogao uspoređivati scenarije.',
    noSnapshotBtn: 'Kreiraj stanje',
    pageTitle: 'Istraži scenarije',
    snapshotPill: '{name}',
    pageSubtitle: 'Modeliraj različite odluke i vidi kako utječu na tvoje trajanje.',

    // ── Start here section ─────────────────────────────────────────────────────
    startHereTitle: 'Kreni ovdje',
    startHereQuit: 'Daj otkaz',
    startHereSideIncome: 'Dodaj dodatni prihod',
    startHereReduce: 'Smanji troškove',
    recommended: 'Preporučeno',

    yourScenarios: 'Tvoji scenariji',
    viewResults: 'Pregledaj rezultate',
    viewAll: 'Prikaži sve scenarije',
    createNew: 'Novi scenarij',
    categoryWork: 'Posao i prihodi',
    stayTitle: 'Ostani na poslu',
    stayDesc: 'Zadrži trenutne prihode i provjeri koliko dugo možeš izdržati ako se ništa ne promijeni.',
    quitTitle: 'Daj otkaz',
    quitDesc: 'Daj otkaz i provjeri koliko dugo ti štednja pokriva troškove.',
    quitSideTitle: 'Daj otkaz + dodatni prihod',
    quitSideDesc: 'Daj otkaz, ali zadrži honorarni ili dodatni prihod.',
    raiseTitle: 'Novi posao / Povišica',
    raiseDesc: 'Isprobaj kako bi viši prihod promijenio tvoje financijsko stanje.',
    reduceHoursTitle: 'Smanjenje radnog vremena',
    reduceHoursDesc: 'Radi manje sati uz manji prihod i nešto niže troškove.',
    freelanceTitle: 'Freelance / Samozaposlenje',
    freelanceDesc: 'Zamijeni stabilnu plaću neizvjesnijim rasponom prihoda iz freelance rada.',
    categoryLife: 'Životne odluke',
    reduceTitle: 'Smanjenje troškova',
    reduceDesc: 'Vidi kako smanjenje troškova utječe na tvoje financijsko trajanje.',
    moveTitle: 'Preseljenje',
    moveDesc: 'Isprobaj kako preseljenje mijenja tvoje mjesečne troškove i trajanje.',
    buyTitle: 'Velika kupovina',
    buyDesc: 'Vidi kako velika jednokratna kupovina utječe na tvoju rezervu i trajanje.',
    roommateTitle: 'Cimer / Dijeljenje stanovanja',
    roommateDesc: 'Dijeli troškove stanovanja s nekim i smanji mjesečne troškove.',
    categoryFinancial: 'Financijske odluke',
    investTitle: 'Počni investirati',
    investDesc: 'Premjesti dio likvidne štednje u investicije i vidi utjecaj na trajanje.',
    payDebtTitle: 'Otplata dijela duga',
    payDebtDesc: 'Iskoristi štednju za smanjenje ukupnog duga i mjesečne rate.',
    categoryRisks: 'Rizici',
    inflationTitle: 'Rast cijena',
    inflationDesc: 'Simuliraj rast životnih troškova koji povećava fiksne i varijabilne troškove.',
    emergencyTitle: 'Izvanredni trošak',
    emergencyDesc: 'Simuliraj neočekivani jednokratni trošak i vidi kako utječe na tvoje trajanje.',
    fabAriaLabel: 'Kreiraj prilagođeni scenarij',
    calculating: 'Kreiranje...',
    calculateResults: 'Izračunaj',
    cancel: 'Odustani',
    quitSideModalTitle: 'Daj otkaz + dodatni prihod',
    quitSideModalDesc: 'Daj otkaz, ali zadrži honorarni ili dodatni prihod.',
    quitSideSideIncomeLabel: 'Očekivani dodatni prihod',
    quitSideSideIncomeHelp: 'Honorarni, freelance ili drugi prihod koji ćeš zadržati',
    reduceModalTitle: 'Smanjenje troškova',
    reduceModalDesc: 'Vidi kako smanjenje troškova utječe na tvoje financijsko trajanje.',
    reduceBy: 'Smanji troškove za',
    moveModalTitle: 'Preseljenje',
    moveModalDesc: 'Isprobaj kako preseljenje mijenja tvoje mjesečne troškove i trajanje.',
    moveUpfrontLabel: 'Troškovi preseljenja',
    moveUpfrontHelp: 'Jednokratni trošak koji se plaća iz štednje',
    moveMonthlyLabel: 'Promjena mjesečnih troškova',
    moveMonthlyHelp: 'Negativno = jeftinije, pozitivno = skuplje',
    buyModalTitle: 'Velika kupovina',
    buyModalDesc: 'Vidi kako velika jednokratna kupovina utječe na tvoju rezervu i trajanje.',
    buyUpfrontLabel: 'Cijena kupovine',
    buyUpfrontHelp: 'Jednokratni trošak koji se plaća iz štednje',
    buyMonthlyLabel: 'Promjena mjesečnih troškova',
    buyMonthlyHelp: 'Tekući troškovi poput osiguranja ili održavanja',
    raiseModalTitle: 'Novi posao / Povišica',
    raiseModalDesc: 'Isprobaj kako bi viši prihod promijenio tvoje financijsko stanje.',
    raiseIncomeLabel: 'Novi mjesečni prihod',
    raiseIncomeHelp: 'Tvoj očekivani prihod nakon povišice ili novog posla',
    reduceHoursModalTitle: 'Smanjenje radnog vremena',
    reduceHoursModalDesc: 'Radi manje sati uz manji prihod. Varijabilni troškovi će se također malo smanjiti.',
    reduceHoursBy: 'Smanji prihod za',
    reduceHoursNote: 'Varijabilni troškovi smanjit će se za pola od postotka smanjenja prihoda.',
    freelanceModalTitle: 'Freelance / Samozaposlenje',
    freelanceModalDesc: 'Zamijeni plaću freelance prihodima. Dodatni prihod se postavlja na nulu, a varijabilni troškovi malo rastu.',
    freelanceIncomeLabel: 'Mjesečni freelance prihod',
    freelanceIncomeHelp: 'Postavi širi raspon kako bi prikazao neizvjesnost freelance prihoda',
    freelanceNote: 'Dodatni prihod bit će postavljen na nulu. Varijabilni troškovi rastu ~10% zbog poslovnih troškova.',
    roommateModalTitle: 'Cimer / Dijeljenje stanovanja',
    roommateModalDesc: 'Dijeli troškove stanovanja s nekim. Fiksni i varijabilni troškovi se smanjuju.',
    roommateBy: 'Smanji troškove stanovanja za',
    roommateNote: 'Varijabilni troškovi smanjit će se za 10%.',
    investModalTitle: 'Počni investirati',
    investModalDesc: 'Premjesti dio likvidne štednje u investicije i postavi opcionalni mjesečni doprinos.',
    investAmountLabel: 'Jednokratni iznos za investiranje',
    investAmountHelp: 'Ovaj iznos prelazi iz likvidne štednje u investicije',
    investMonthlyLabel: 'Mjesečni doprinos',
    investMonthlyHelp: 'Opcionalno: koliko planiraš investirati svaki mjesec unaprijed',
    investNote: 'Investicije imaju 30% popust pri ranom povlačenju u izračunu trajanja.',
    payDebtModalTitle: 'Otplata dijela duga',
    payDebtModalDesc: 'Iskoristi likvidnu štednju za smanjenje duga i snižavanje mjesečne rate.',
    payDebtAmountLabel: 'Iznos za otplatu',
    payDebtAmountHelp: 'Smanjuje ukupni dug i mjesečnu ratu proporcionalno',
    payDebtNoDebt: 'Nema duga u ovom stanju',
    inflationModalTitle: 'Rast cijena',
    inflationModalDesc: 'Simuliraj rast životnih troškova. Fiksni i varijabilni troškovi rastu.',
    inflationBy: 'Povećaj troškove za',
    inflationNote: 'Varijabilni troškovi rastu po punoj stopi. Fiksni troškovi rastu po 60% te stope.',
    emergencyModalTitle: 'Izvanredni trošak',
    emergencyModalDesc: 'Simuliraj neočekivani jednokratni trošak koji se plaća iz likvidne štednje.',
    emergencyAmountLabel: 'Iznos troška',
    emergencyAmountHelp: 'Ovaj iznos odmah se oduzima od likvidne štednje',
    customModalTitle: 'Prilagođeni scenarij',
    customModalDesc: 'Kreiraj vlastiti scenarij prilagođavanjem prihoda, troškova, štednje ili dugova i vidi kako bi se tvoje financije promijenile.',
    customNameDefault: 'Prilagođeni scenarij',
    customNameLabel: 'Naziv scenarija',
    customNamePlaceholder: 'npr. Pola radnog vremena + freelance',
    customPrimaryLabel: 'Primarni prihod',
    customPrimaryHelp: 'Što bi se desilo s tvojim prihodom od posla?',
    customSideLabel: 'Dodatni prihod',
    customSideHelp: 'Svaki drugi prihod koji očekuješ',
    // ── Custom scenario multi-step modal ──────────────────────────────────────
    customStep1: 'Naziv',
    customStep2: 'Promjene',
    customStep3: 'Postavi',
    customFieldsHint: 'Polja koja ne aktiviraš ostat će ista kao u tvom trenutnom stanju.',
    customNoChanges: 'Aktiviraj barem jedno polje za nastavak.',
    customGroupIncome: 'Prihodi',
    customGroupExpenses: 'Troškovi',
    customGroupSavings: 'Štednja i ulaganja',
    customGroupDebt: 'Dug',
    customFixedLabel: 'Fiksni troškovi',
    customFixedHelp: 'Najam, režije, pretplate — redovni fiksni troškovi',
    customVariableLabel: 'Varijabilni troškovi',
    customVariableHelp: 'Hrana, prijevoz, zabava — troškovi koji se mijenjaju iz mjeseca u mjesec',
    customLiquidLabel: 'Likvidna štednja',
    customLiquidHelp: 'Gotovina i lako dostupna sredstva',
    customInvestmentsLabel: 'Ulaganja',
    customInvestmentsHelp: 'Dionice, mirovinski fondovi (mogu imati penale za prijevremeno podizanje)',
    customTotalDebtLabel: 'Ukupni dug',
    customTotalDebtHelp: 'Kreditne kartice, osobni zajmovi (bez hipoteke)',
    customDebtPaymentLabel: 'Mjesečne otplate duga',
    customDebtPaymentHelp: 'Minimalni obavezni mjesečni iznosi',
    customBack: 'Natrag',
    customNext: 'Dalje',
    nameStay: 'Ostani na poslu',
    nameQuit: 'Daj otkaz',
    nameQuitSide: 'Daj otkaz + dodatni prihod',
    nameCutExpenses: 'Smanjenje troškova ({pct}%)',
    nameRaise: 'Novi posao / Povišica',
    nameMove: 'Preseljenje',
    nameBuy: 'Velika kupovina',
    nameReduceHours: 'Smanjeno radno vrijeme (−{pct}%)',
    nameFreelance: 'Freelance / Samozaposlenje',
    nameRoommate: 'Dijeljenje stana (−{pct}%)',
    nameInvest: 'Počni investirati',
    namePayDebt: 'Otplata duga',
    nameInflation: 'Rast cijena (+{pct}%)',
    nameEmergency: 'Izvanredni trošak',
    typeStay: 'Ostani',
    typeQuit: 'Otkaz',
    typeQuitSide: 'Otkaz + prihod',
    typeReduce: 'Smanjenje troškova',
    typeRaise: 'Novi posao / Povišica',
    typeMove: 'Preseljenje',
    typeBuy: 'Kupovina',
    typeCustom: 'Prilagođeno',
    typeReduceHours: 'Smanjeno radno vr.',
    typeFreelance: 'Freelance',
    typeRoommate: 'Cimer',
    typeInvest: 'Investiranje',
    typePayDebt: 'Otplata duga',
    typeInflation: 'Inflacija',
    typeEmergency: 'Izvanredni',
  },

  // ─── Results page ─────────────────────────────────────────────────────────────
  results: {
    notFoundTitle: 'Scenarij nije pronađen',
    notFoundDesc: 'Scenarij koji tražiš ne postoji.',
    backToScenarios: 'Natrag na scenarije',
    yourRunway: 'Tvoje trajanje',
    indefinite: 'Neograničeno',
    cashFlowNegTitle: 'Negativan novčani tok',
    cashFlowNegDesc: 'Tvoji troškovi premašuju prihode. Trajanje se računa koliko dugo štednja može pokriti mjesečni deficit.',
    whatThisMeans: 'Što to znači',
    zoneSafeBase: 'Imaš solidnu financijsku rezervu.',
    zoneSafeInfinite: ' Tvoji prihodi pokrivaju troškove. Dugoročno gradiš bogatstvo.',
    zoneSafeFinite: ' S trajanjem od {runway}, imaš vremena donositi odluke bez pritiska.',
    zoneCaution: 'Financije su ti upravljive, ali bi trebalo obratiti pozornost. S trajanjem od {runway} imaš određenu rezervu, ali izbjegavaj velike neočekivane troškove.',
    zoneStress: 'Financijsko trajanje ti je ograničeno. S rezervom od samo {runway}, razmisli o povećanju prihoda ili smanjenju troškova prije donošenja većih odluka.',
    zoneCritical: 'Financije ti odmah trebaju pozornost. S trajanjem od {runway}, fokusiraj se na stabilizaciju prije donošenja rizičnih odluka.',
    runwayEstimatesTitle: 'Procjena trajanja',
    runwayEstimatesSubtitle: 'Koliko dugo će ti trajati štednja u svakom scenariju',
    runwayUnifiedDescSafe: 'Štednja je održiva u svim scenarijima.',
    runwayUnifiedDescCaution: 'Svi scenariji vode do istog ishoda.',
    runwayUnifiedDescStress: 'Svi scenariji rezultiraju istim ograničenim trajanjem.',
    bestCase: 'Optimalno',
    realistic: 'Realno',
    worstCase: 'Pesimistično',
    runwaySpectrumInsightGainOne: 'Optimistični scenarij daje ti 1 mj. više',
    runwaySpectrumInsightGain: 'Optimistični scenarij daje ti +{n} mj. više',
    runwaySpectrumInsightSame: 'Trajanje je konzistentno u svim scenarijima',
    runwaySpectrumInsightInfinite: 'Optimistični scenarij vodi do neograničenog trajanja',
    cashFlowTitle: 'Mjesečni novčani tok',
    cashFlowSubtitle: 'Prihodi minus troškovi svaki mjesec',
    cashFlowUnifiedDesc: 'Mjesečni rezultat temeljen na tvojim točnim unosima.',
    // ── Invest scenario: liquidity impact ────────────────────────────────────
    investCardTitle: 'Utjecaj na likvidnost',
    investCardSubtitle: 'Što se mijenja kad preseliš novac u investicije',
    investedAmount: 'Jednokratni investirani iznos',
    investLiquidAfter: 'Preostala gotovina',
    investBufferLabel: 'Sigurnosna rezerva',
    investBufferUnit: 'mj.',
    investAssessmentSafe: 'Sigurno. Zadržavaš zdravu rezervu gotovine.',
    investAssessmentBorderline: 'Granično. Razmisli o nešto manjem iznosu.',
    investAssessmentRisky: 'Rizično. Gotovinska rezerva pada ispod sigurne razine.',

    // ── Invest scenario: monthly impact ──────────────────────────────────────
    investMonthlyTitle: 'Mjesečno ulaganje',
    investMonthlySubtitle: 'Kako redoviti doprinos utječe na novčani tok i trajanje',
    investMonthlyAmount: 'Mjesečni doprinos',
    investMonthlyCashFlow: 'Neto novčani tok',
    investSustainableSafe: 'Održivo. Mjesečno ulaganje stane unutar prihoda bez trošenja štednje.',
    investSustainableTight: 'Izvedivo, ali prati rezervu. Pri ovom tempu trajanje ti je {runway}.',
    investSustainableRisky: 'Previše agresivno. Razmisli o manjem mjesečnom iznosu kako bi zaštitio rezerve.',

    // ── Invest scenario: potential returns ───────────────────────────────────
    investReturnsTitle: 'Potencijalni prinosi',
    investReturnsSubtitle: 'Jednostavna projekcija za 5 godina pri različitim stopama rasta',
    investReturnsTotalLabel: 'Ukupno investirano kroz 5 godina',
    investReturnsGoodLabel: 'Dobro',
    investReturnsAvgLabel: 'Prosječno',
    investReturnsPoorLabel: 'Slabo',
    investReturnsGoodRate: 'oko 7% godišnje',
    investReturnsAvgRate: 'oko 3.5% godišnje',
    investReturnsPoorRate: 'oko -1% godišnje',
    investReturnsNote: 'Samo ilustrativne projekcije. Stvarni prinosi variraju i nisu zajamčeni.',

    compareThis: 'Usporedi ovaj scenarij',
    tryAnother: 'Isprobaj drugi scenarij',
  },

  // ─── Compare page ─────────────────────────────────────────────────────────────
  compare: {
    notEnoughTitle: 'Nedovoljno scenarija',
    notEnoughDesc: 'Trebaš barem dva scenarija za usporedbu. Najprije kreiraj više scenarija.',
    backToScenarios: 'Natrag na scenarije',
    backAriaLabel: 'Idi natrag',
    pageTitle: 'Usporedba scenarija',
    pageSubtitle: 'Jedan uz drugi, vidi razliku',
    scenarioA: 'Scenarij A',
    scenarioB: 'Scenarij B',
    choosePlaceholder: 'Odaberi scenarij…',
    selectPrompt: 'Odaberi dva različita scenarija gore kako bi ih usporedio.',
    runway: 'Trajanje',
    monthlyCashFlow: 'Mjesečni novčani tok',
    lowestSavingsPoint: 'Najniža točka štednje',
    runwayDifference: 'Razlika u trajanju',
    cashFlowLabel: 'Novčani tok',
    recoveryToBaseline: 'Oporavak na polazište',
    noChange: 'Bez promjene',
    monthsLonger: '{n} mj. dulje',
    monthsShorter: '{n} mj. kraće',
    gainsIndefinite: 'Bez ograničenja',
    runwayBecomesIndefinite: 'Trajanje neograničeno',
    safetyLimited: 'Sigurnost ograničena',
    toNMonths: '→ {n} mj.',
    notRecoverable: 'Bez oporavka',
    baselineNotPositive: 'Osnovni novčani tok nije pozitivan',
    noRecovery: 'Bez oporavka',
    noDip: 'Scenarij ne pada ispod polazišnog stanja',
    approxMonths: '~{n} mj.',
    timeToRebuild: 'Oporavak na polazište',
    exceedsRunway: 'Prelazi {n} mj. rezervu',
    cashFlowMore: '{amount} više',
    cashFlowLess: '{amount} manje',
    stabilityImproves: 'Mjesečna stabilnost raste za {amount}',
    stabilityDrops: 'Mjesečna stabilnost pada za {amount}',
    impactTitle: 'Utjecaj odluke',
    impactSubtitle: 'Ukupan pomak od osnovne stabilnosti',
    impactAxisLeft: 'Jače',
    impactAxisCenter: 'Polazište',
    impactAxisRight: 'Viši rizik',
    severityUpgrade: 'Značajno poboljšanje',
    severityModeImprove: 'Umjereno poboljšanje',
    severitySlightImprove: 'Blago poboljšanje',
    severityNoChange: 'Bez strukturnih promjena',
    severitySlightRisk: 'Blago povećanje rizika',
    severityModeRisk: 'Umjereno povećanje rizika',
    severityHighRisk: 'Značajno povećanje rizika',
    impactMinor: 'Manja promjena',
    impactModerate: 'Umjerni pomak',
    impactStructural: 'Strukturna razlika',
    impactMinorDesc: 'Male prilagodbe s minimalnim utjecajem na financijsko stanje.',
    impactModerateDesc: 'Primjetne promjene koje mijenjaju financijsku putanju.',
    impactCashFlowNeg: 'Novčani tok postaje negativan, pa će se štednja smanjivati svaki mjesec.',
    impactRunwayDrops: 'Trajanje pada s neograničenog na {n} mj.',
    impactRunwayIndefinite: 'Ova opcija daje neograničeno trajanje.',
    impactRebuildYear: 'Obnova štednje trajat će dulje od godinu dana (~{n} mj.).',
    impactFundamental: 'Temeljni pomak u financijskom položaju.',
    symmetricInsight: 'Financijska struktura ostaje nepromijenjena. Ovo je optimizacijska odluka.',
    summaryBothIndefiniteIdentical: 'Oba scenarija imaju identičan novčani tok i neograničenu rezervu.',
    summaryBothIndefiniteImproves: 'Obje rezerve ostaju neograničene. Novčani tok raste za {cashDiff}/mj.',
    summaryBothIndefiniteDrops: 'Obje rezerve ostaju neograničene. Novčani tok pada za {cashDiff}/mj.',
    summaryInfiniteToFinite: 'Ovo te premješta s neograničene sigurnosti na {n} mj. rezerve.',
    summaryFiniteToInfinite: 'Ovo ti daje neograničenu rezervu s {cashDiff}/mj. više stabilnosti.',
    summaryRecoveryShort: 'Obnova traje oko {recovery} mj., unutar {runway}-mjes. rezerve.',
    summaryRecoveryAligned: 'Oporavak i rezerva su usklađeni na {n} mj., uz malu marginu za iznenađenja.',
    summaryRecoveryTight: 'Imaš {runway} mj. rezerve, ali oporavak traje {recovery} mj. — margina je tijesna.',
    summaryRecoveryLong: 'Imaš {runway} mj. rezerve, ali obnova traje otprilike {ratio}x dulje.',
    summaryCashImproved: 'Novčani tok raste za {cashDiff}/mj., ali rezerva se skraćuje za {n} mj.',
    summaryRunwayAdded: 'Ovo dodaje {n} mj. rezerve uz pomak novčanog toka od {cashDiff}/mj.',
    summaryIdentical: 'Oba scenarija imaju identične projekcije.',
    summaryCashShifts: 'Novčani tok se pomiče za {cashDiff}/mj. bez promjene {runway}-mjes. rezerve.',
    bufferTitle: 'Financijska rezerva',
    bufferSubtitle: 'Kako se rezerva mijenja pod svakim odabirom',
    savingsStartDeclining: 'Štednja počinje opadati',
    lowestSavingsPoint2: 'Najniža točka štednje',
    monthN: 'Mj. {n}',
    never: 'Nikada',
    now: 'Sada',
    bufferStrengthTitle: 'Snaga rezerve',
    bufferPreserved: 'Rezerva u potpunosti očuvana',
    bufferCollapse: 'Pad rezerve',
    bufferUpgrade: 'Strukturno poboljšanje',
    bufferIndefinite: 'Neograničeno',
    bufferStable: 'Stabilno',
    bufferLessThan1Mo: '<1 mj.',
    bufferNMo: '{n} mj.',
    bufferNYr: '{n} god.',
    bufferStronger: '+{pct}% jače od polazišta',
    bufferReduced: 'Smanjeno na {pct}% polazišta',
  },

  // ─── Scenario Health card ─────────────────────────────────────────────────────
  health: {
    title: 'Zdravlje scenarija',
    subtitleSafe: 'Stabilnost i otpornost s vremenom',
    subtitleRisk: 'Kako se ovaj scenarij razvija s vremenom',
    resilienceChecks: 'Provjere otpornosti',
    whatCouldImprove: 'Što bi moglo poboljšati ovo',
    comfortBufferMonthsOf: '{n} mj. troškova',
    comfortBufferStatusLow: 'Ispod sigurne razine',
    comfortBufferStatusMid: 'Umjereno',
    comfortBufferStatusSafe: 'Sigurno',
    comfortBufferProgress: '{current} / {target} mj.',
    comfortBufferInsightLow: 'Nedostaje ti {n} mj. do sigurne rezerve',
    comfortBufferInsightSafe: 'Rezerva pokriva {months} mj. troškova',
    comfortBufferProjection: 'Ovim tempom dosegnut ćeš sigurnosnu rezervu za {n} mj.',
    zoneSafe: 'SIGURNO',
    zoneCaution: 'OPREZ',
    zoneStress: 'STRES',
    zoneCritical: 'KRITIČNO',
    today: 'Danas',
    monthN: 'Mj. {n}',
    in12Months: 'Za 12 mj.',
    comfortBuffer: 'Sigurnosna rezerva',
    savingsDepleted: 'Štednja iscrpljena',
    todayDesc: '{runway}',
    indefiniteRunway: 'Neograničeno trajanje',
    monthsRunway: '{n} mj. trajanja',
    savingsIn12Months: '{delta}{amount} štednje (realno)',
    belowComfortBuffer: 'Ispod sigurnosne rezerve',
    notReachedIn5Years: 'Ne dostiže se u 5 godina',
    neverBreachedIn5Years: 'U zadnjih 5 godina rezerva nije bila probijena',
    safeRunwayText: '{runway} trajanja (realno)',
    sideIncomeCondition: 'Ako dodatni prihod dostigne {amount}/mj.',
    expenseDropCondition: 'Ako troškovi padnu za {amount}/mj.',
    whatIfSideIncomeTitle: 'Dodaj prihod',
    whatIfExpenseCutTitle: 'Smanji troškove',
    compareScenario: 'Usporedi scenarij',
    syntheticSideIncomeName: 'S +{amount}/mj. prihoda',
    syntheticExpenseCutName: 'S −{amount}/mj. manje troškova',
    breakEvenMarginLabel: 'Margina pokrića',
    breakEvenCanLose: 'Možeš izgubiti do {amount}/mj. i ostati u SIGURNOJ zoni.',
    breakEvenAtBreakEven: 'Trenutno si na točki pokrića. Svaki gubitak prihoda smanjuje zonu.',
    stressTestLabel: 'Stres-test',
    stressBreaks: 'Uz rast troškova od {amount}/mj., sigurnosna rezerva bi se potrošila za oko {month} mj.',
    stressNotBreached: 'Uz rast troškova od {amount}/mj., sigurnosna rezerva ostaje netaknuta 5+ godina.',
    bufferHoldsIn5Years: 'Rezerva ostaje iznad cilja dulje od 5 godina',
    solventIn5Years: 'Sredstva traju dulje od 5 godina',
    alreadyBelowBuffer: 'Već ispod sigurnosne rezerve',
    alreadyDepleted: 'Sredstva su već iscrpljena',
  },

  // ─── Bottom navigation ───────────────────────────────────────────────────────
  nav: {
    snapshot: 'Stanje',
    scenarios: 'Scenariji',
    history: 'Povijest',
  },

  // ─── Header / profile dropdown ───────────────────────────────────────────────
  header: {
    exportSummary: 'Izvezi sažetak',
    profileMenu: 'Izbornik profila',
    myProfile: 'Moj profil',
    logOut: 'Odjavi se',
  },

  // ─── Support page ─────────────────────────────────────────────────────────────

  support: {
    title: 'Podrška',
    subtitle: 'Kako ti možemo pomoći danas?',
    goBack: 'Natrag',
    reasonAccount: 'Poteškoća s računom',
    reasonScenario: 'Poteškoća sa scenarijem',
    reasonBilling: 'Pitanje o naplati',
    reasonFeature: 'Prijedlog nove mogućnosti',
    reasonBug: 'Prijava greške',
    reasonOther: 'Nešto drugo',
    messageLabel: 'Opiši problem',
    messagePlaceholder: 'Opiši nam što se dogodilo…',
    attachLabel: 'Priloži fotografiju (nije obavezno)',
    attachRemove: 'Ukloni prilog',
    send: 'Pošalji',
    sending: 'Slanje…',
    successTitle: 'Zahtjev poslan',
    successMessage: 'Tvoj zahtjev za podršku je uspješno poslan. Javit ćemo ti se u roku 24–48 sati.',
    errorTitle: 'Nešto je pošlo po krivu',
    errorMessage: 'Nismo uspjeli poslati tvoj zahtjev. Pokušaj ponovo.',
    comingSoon: 'Odgovor možeš očekivati unutar 24–48 sati.',
  },

  // ─── Upgrade modal ────────────────────────────────────────────────────────────
  upgrade: {
    title: 'Otključaj Pro',
    proBadge: 'Pro',
    featureUnlimited: 'Neograničena stanja i scenariji',
    featurePDF: 'PDF izvoz i dijeljivi izvještaji',
    featureCompare: 'Usporedbe scenarija jedan uz drugi',
    cta: 'Nadogradi na Pro',
    dismiss: 'Možda kasnije',
    reasonSnapshotLimit: 'Dostigao si limit stanja na Besplatnom planu.',
    reasonScenarioLimit: 'Dostigao si limit scenarija na Besplatnom planu.',
    reasonPDF: 'Izvezi odluku kao PDF, dostupno na Pro planu.',
    reasonCompare: 'Usporedi scenarije jedan uz drugog, dostupno na Pro planu.',
    reasonDeleteScenario: 'Brisanje scenarija dostupno je na Pro planu. Nadogradi kako bi slobodno upravljao svojim scenarijima.',
    compareLocked: 'Usporedba scenarija',
    compareLockedDesc: 'Usporedi scenarije jedan uz drugog i razumij strukturnu razliku između puteva.',
    compareLearnMore: 'Nadogradi na Pro',
  },

  // ─── Welcome to Pro modal ─────────────────────────────────────────────────────
  welcomePro: {
    welcomeTitle: 'Dobrodošao u Pro',
    welcomeSubtitle: 'Modeliraj odluke bez ograničenja. Kreni naprijed s jasnoćom.',
    welcomeCta: 'Nastavi',
    step1Title: 'Neograničeni scenariji',
    step1Desc: 'Kreiraj koliko god stanja i puteva odlučivanja trebaš.',
    step2Title: 'Usporedba scenarija',
    step2Desc: 'Vidi strukturnu razliku između bilo koja dva scenarija jednim pogledom.',
    step3Title: 'Izvezi odluke',
    step3Desc: 'Generiraj čist, djeljivi izvještaj kad god budeš spreman.',
    ctaContinue: 'Nastavi',
    ctaFinish: 'Počni istraživati',
    skip: 'Preskoči',
  },

  // ─── Profile page ─────────────────────────────────────────────────────────────
  profile: {
    // ── Page header ──────────────────────────────────────────────────────────
    title: 'Profil',
    description: 'Upravljaj podacima računa, pretplatom i osobnim postavkama na jednom mjestu.',
    goBack: 'Natrag',
    settingsAriaLabel: 'Postavke',
    editDisplayName: 'Uredi ime',

    // ── User card ─────────────────────────────────────────────────────────────
    freePlan: 'Besplatni plan',
    memberSince: 'Član od',

    // ── Subscription card ─────────────────────────────────────────────────────
    subscriptionTitle: 'Pretplata',
    planFree: 'Besplatno',
    planActive: 'Aktivno',
    nextBilling: 'Sljedeća naplata',
    noUpcomingCharges: 'Nema nadolazećih troškova',
    renewsOn: 'Obnavlja se',
    expiresOn: 'Istječe',
    noActiveSubscription: 'Nema aktivne pretplate',
    paymentIssue: 'Problem s plaćanjem — ažuriraj naplatu',
    upgradePlan: 'Nadogradi plan',
    manageSubscription: 'Upravljaj pretplatom',
    subscriptionComingSoon: 'Upravljanje pretplatom uskoro dolazi.',

    // ── Support card ──────────────────────────────────────────────────────────
    supportTitle: 'Podrška',
    contactSupport: 'Kontaktiraj podršku',
    supportHint: 'Obično odgovorimo unutar 24–48 sati.',
    supportComingSoon: 'Inbox podrške uskoro dolazi.',

    // ── Log out ───────────────────────────────────────────────────────────────
    logOut: 'Odjavi se',

    // ── Log out confirmation modal ────────────────────────────────────────────
    logOutTitle: 'Odjaviti se?',
    logOutMessage: 'Morat ćeš se ponovo prijaviti kako bi pristupio podacima.',
    logOutConfirm: 'Odjavi se',
    cancel: 'Odustani',

    // ── Settings modal ────────────────────────────────────────────────────────
    settingsTitle: 'Postavke',
    close: 'Zatvori',
    languageLabel: 'Jezik',
    currencyLabel: 'Valuta',
    savedToast: 'Spremljeno.',
    saveFailedToast: 'Nije moguće spremiti. Pokušaj ponovo.',

    // ── Edit name modal ───────────────────────────────────────────────────────
    editNameTitle: 'Uredi ime',
    namePlaceholder: 'Tvoje ime',
    nameTooLong: 'Ime može imati najviše 40 znakova.',
    nameUpdatedToast: 'Ime je ažurirano.',
    saveBtn: 'Spremi',
    savingBtn: 'Spremam…',

    // ── Account card ──────────────────────────────────────────────────────────
    accountTitle: 'Račun',
    deleteAccount: 'Obriši račun',
    deleteAccountHint: 'Ova radnja trajno uklanja sve tvoje podatke.',

    // ── Delete account confirmation modal ─────────────────────────────────────
    deleteModalTitle: 'Obrisati račun?',
    deleteModalBody: 'Ova radnja je trajna. Svi scenariji i podaci bit će obrisani.',
    deleteModalInputPlaceholder: 'Upiši DELETE za potvrdu',
    deleteModalConfirm: 'Trajno obriši',
    deleteModalCancel: 'Odustani',
    deleteAccountComingSoon: 'Brisanje računa nije još dostupno u ovoj verziji.',
    deleteAccountError: 'Nešto je pošlo po krivu. Tvoj račun nije obrisan.',
    deleteAccountDeleting: 'Brisanje…',

    // ── App card ──────────────────────────────────────────────────────────────
    appTitle: 'Aplikacija',
    appInstall: 'Preuzmi Easeful',
    appInstallDesc: 'Instaliraj aplikaciju na svoj mobitel za još ugodnije korisničko iskustvo.',
    appInstalled: 'Easeful je instaliran na ovom uređaju',
  },

  // ─── PWA install banner ───────────────────────────────────────────────────────
  installBanner: {
    text: 'Dodaj na početni zaslon',
    install: 'Instaliraj',
    later: 'Ne sada',
  },

  // ─── PWA update banner ────────────────────────────────────────────────────────
  updateBanner: {
    text: 'Dostupna je nova verzija',
    refresh: 'Osvježi',
    later: 'Kasnije',
  },
};
