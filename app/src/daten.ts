import type {
  Abgelegt, Aufgabe, AnrufSms, AppDaten, Eintrag, Frist, Mail, Prioritaet, Termin,
} from './types';

/**
 * Prüft und bereinigt die App-Daten. Die Datei wird von einem KI-Lauf erzeugt –
 * deshalb wird jedes Feld defensiv gelesen: Unbekanntes wird ignoriert, Fehlendes
 * bekommt Standardwerte, Links werden nur mit https:// akzeptiert.
 */
export function pruefeAppDaten(roh: unknown): AppDaten {
  if (!istObjekt(roh)) throw new Error('App-Daten sind kein JSON-Objekt.');
  const r = roh as Record<string, unknown>;
  return {
    version: typeof r.version === 'number' ? r.version : 1,
    erstellt: text(r.erstellt) || new Date(0).toISOString(),
    push: text(r.push, 300) || undefined,
    wichtig: liste(r.wichtig, eintrag),
    termine: liste(r.termine, termin).sort((a, b) => a.start.localeCompare(b.start)),
    fristen: liste(r.fristen, frist).sort((a, b) => a.datum.localeCompare(b.datum)),
    mails: liste(r.mails, mail),
    anrufeSms: liste(r.anrufeSms ?? r.anrufe_sms, anrufSms),
    aufgaben: liste(r.aufgaben, aufgabe),
    auffaellig: liste(r.auffaellig, (x) => text(x, 400) || null),
    abgelegt: liste(r.abgelegt, abgelegt),
    erledigt: liste(r.erledigt, (x) => text(x, 300) || null),
    links: linksObjekt(r.links),
  };
}

// --------------------------------------------------------------------- Hilfen
const istObjekt = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);

function text(x: unknown, max = 500): string {
  return typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}

/** Nur https-Links zulassen (keine javascript:, intent: o. Ä.). */
export function sichererLink(x: unknown): string | undefined {
  const s = text(x, 4000);
  return /^https:\/\/[^\s]+$/i.test(s) ? s : undefined;
}

/** Nur Claude-Links mit vorausgefülltem Auftrag zulassen. */
export function claudeLink(x: unknown): string | undefined {
  const s = sichererLink(x);
  return s && s.startsWith('https://claude.ai/new?q=') ? s : undefined;
}

function prio(x: unknown): Prioritaet {
  const s = text(x).toUpperCase().replace('Ä', 'AE');
  return s === 'DRINGEND' || s === 'BALD' ? s : 'SPAETER';
}

function liste<T>(x: unknown, fn: (e: unknown) => T | null): T[] {
  if (!Array.isArray(x)) return [];
  return x.map(fn).filter((e): e is T => e !== null).slice(0, 50);
}

const ISO_TAG = /^\d{4}-\d{2}-\d{2}$/;
const ISO_ZEIT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

function eintrag(x: unknown): Eintrag | null {
  if (typeof x === 'string') return text(x) ? { text: text(x) } : null;
  if (!istObjekt(x) || !text(x.text)) return null;
  return { text: text(x.text), link: sichererLink(x.link), claudeLink: claudeLink(x.claudeLink ?? x.claude_link) };
}

function termin(x: unknown): Termin | null {
  if (!istObjekt(x)) return null;
  const start = text(x.start, 40);
  if (!text(x.titel) || !(ISO_TAG.test(start) || ISO_ZEIT.test(start))) return null;
  return {
    start, titel: text(x.titel, 200), ort: text(x.ort, 200) || undefined,
    hinweis: text(x.hinweis, 300) || undefined, offen: x.offen === true, link: sichererLink(x.link),
  };
}

function frist(x: unknown): Frist | null {
  if (!istObjekt(x) || !ISO_TAG.test(text(x.datum, 10)) || !text(x.was)) return null;
  return {
    datum: text(x.datum, 10), was: text(x.was, 300), vorgang: text(x.vorgang, 100) || undefined,
    prioritaet: prio(x.prioritaet), errechnet: x.errechnet === true,
    link: sichererLink(x.link), claudeLink: claudeLink(x.claudeLink ?? x.claude_link),
  };
}

function mail(x: unknown): Mail | null {
  if (!istObjekt(x) || !text(x.betreff)) return null;
  return {
    absender: text(x.absender, 120), betreff: text(x.betreff, 200),
    wasTun: text(x.wasTun ?? x.was_tun, 300), entwurf: x.entwurf === true,
    link: sichererLink(x.link), claudeLink: claudeLink(x.claudeLink ?? x.claude_link),
  };
}

function aufgabe(x: unknown): Aufgabe | null {
  if (typeof x === 'string') return text(x) ? { was: text(x), prioritaet: 'SPAETER' } : null;
  if (!istObjekt(x) || !text(x.was)) return null;
  return { was: text(x.was, 300), vorgang: text(x.vorgang, 100) || undefined, prioritaet: prio(x.prioritaet), claudeLink: claudeLink(x.claudeLink ?? x.claude_link) };
}

function anrufSms(x: unknown): AnrufSms | null {
  if (!istObjekt(x) || !text(x.text)) return null;
  const art = x.art === 'sms' || x.art === 'erledigt' ? x.art : 'anruf';
  return { art, text: text(x.text, 300) };
}

function abgelegt(x: unknown): Abgelegt | null {
  if (!istObjekt(x) || !text(x.name)) return null;
  return { name: text(x.name, 200), ordner: text(x.ordner, 200), link: sichererLink(x.link) };
}

function linksObjekt(x: unknown): AppDaten['links'] {
  if (!istObjekt(x)) return {};
  return { gedaechtnis: sichererLink(x.gedaechtnis), notizen: sichererLink(x.notizen), briefing: sichererLink(x.briefing) };
}

/** Wandelt Kalender-Ereignisse der Google Calendar API in Termine um. */
export function kalenderZuTerminen(items: unknown): Termin[] {
  if (!Array.isArray(items)) return [];
  const out: Termin[] = [];
  for (const e of items) {
    if (!istObjekt(e) || e.status === 'cancelled') continue;
    const s = istObjekt(e.start) ? e.start : {};
    const start = text(s.dateTime, 40) || text(s.date, 10);
    if (!start) continue;
    const ich = Array.isArray(e.attendees) ? e.attendees.find((a) => istObjekt(a) && a.self === true) : undefined;
    out.push({
      start,
      titel: text(e.summary, 200) || '(ohne Titel)',
      ort: text(e.location, 200) || undefined,
      offen: istObjekt(ich) && ich.responseStatus === 'needsAction',
      link: sichererLink(e.htmlLink),
    });
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
}
