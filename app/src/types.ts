/**
 * Datenformat der Datei „Tagesbuddy – App-Daten.json“, die die tägliche
 * Tagesbuddy-Routine in den privaten Drive-Ordner schreibt.
 * Beschreibung des Formats: vorlagen/app-daten.md im Repository.
 */
export type Prioritaet = 'DRINGEND' | 'BALD' | 'SPAETER';

export interface Eintrag {
  text: string;
  link?: string; // Quelle (Gmail, Outlook, Drive …)
  claudeLink?: string; // https://claude.ai/new?q=… (vorausgefüllter Auftrag)
}

export interface Termin {
  start: string; // ISO-Zeitpunkt oder JJJJ-MM-TT (ganztägig)
  titel: string;
  ort?: string;
  hinweis?: string;
  offen?: boolean; // Einladung noch nicht beantwortet
  link?: string;
}

export interface Frist {
  datum: string; // JJJJ-MM-TT
  was: string;
  vorgang?: string;
  prioritaet: Prioritaet;
  errechnet?: boolean;
  link?: string;
  claudeLink?: string;
}

export interface Mail {
  absender: string;
  betreff: string;
  wasTun: string;
  entwurf?: boolean;
  link?: string;
  claudeLink?: string;
}

export interface Aufgabe {
  was: string;
  vorgang?: string;
  prioritaet: Prioritaet;
  claudeLink?: string;
}

export interface AnrufSms {
  art: 'anruf' | 'sms' | 'erledigt';
  text: string;
}

export interface Abgelegt {
  name: string;
  ordner: string;
  link?: string;
}

export interface AppDaten {
  version: number;
  erstellt: string; // ISO-Zeitpunkt des Laufs
  push?: string;
  wichtig: Eintrag[];
  termine: Termin[];
  fristen: Frist[];
  mails: Mail[];
  anrufeSms: AnrufSms[];
  aufgaben: Aufgabe[];
  auffaellig: string[];
  abgelegt: Abgelegt[];
  erledigt: string[];
  links: { gedaechtnis?: string; notizen?: string; briefing?: string };
}

/** Was die App gerade anzeigt, inklusive Herkunft. */
export interface Anzeige {
  daten: AppDaten | null;
  briefingText?: string; // Fallback, wenn es noch keine App-Daten gibt
  liveTermine?: Termin[]; // direkt aus dem Google Kalender
  geladen: string; // ISO-Zeitpunkt, wann die App zuletzt geladen hat
  quelle: 'drive' | 'cache' | 'demo';
  warnungen: string[];
}
