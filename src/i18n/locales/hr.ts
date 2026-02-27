import type { Translations } from './en';

// ─── Croatian ─────────────────────────────────────────────────────────────────
//
// Typed against `Translations` (derived from en.ts) so TypeScript will error
// if any key is missing or a key is added to en.ts without a HR counterpart.

export const hr: Translations = {
  welcome: {
    subtitle: 'Financijska jasnoća za životne odluke',
    jobTitle: 'Mogu li priuštiti dati otkaz?',
    jobDesc: 'Saznajte točno koliko se dugo možete financijski održati',
    citiesTitle: 'Što ako se preselim u drugi grad?',
    citiesDesc: 'Usporedite scenarije i razumijte pravi utjecaj',
    businessTitle: 'Trebam li pokrenuti sporedni posao?',
    businessDesc: 'Modelirajte različite izvore prihoda i vidite sigurnosnu marginu',
    valueProp1: 'Bez bankovnih veza. Bez složenih proračuna.',
    valueProp2: 'Samo iskreni brojevi koji vam pomažu odlučiti.',
    cta: 'Početak',
    privacy: 'Osmišljeno kako bi vam pomoglo razmišljati jasno.',
  },
};
