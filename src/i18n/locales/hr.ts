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
};
