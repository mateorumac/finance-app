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
    generate: 'Generiraj PDF',
    generating: 'Generiram…',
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
  },
};
