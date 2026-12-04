import type { AppDaten } from './types';

/** Frei erfundene Beispieldaten – zum Ausprobieren ohne Google-Anmeldung. */
export function demoDaten(jetzt: Date = new Date()): AppDaten {
  const tag = (plus: number) => {
    const d = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() + plus);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const claude = 'https://claude.ai/new?q=' + encodeURIComponent('Du bist mein Sekretär Tagesbuddy. (Beispielauftrag aus dem Demo-Modus) Sende nichts ab.');
  return {
    version: 1,
    erstellt: new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate(), 6, 41).toISOString(),
    push: 'Heute 10:30 Zahnarzt · Frist Stromvertrag morgen',
    wichtig: [
      { text: 'Stromvertrag: Kündigung muss bis morgen beim Anbieter sein', claudeLink: claude },
      { text: 'Einladung zum Elternabend noch nicht beantwortet' },
    ],
    termine: [
      { start: `${tag(0)}T10:30:00+01:00`, titel: 'Zahnarzt Dr. Beispiel', ort: 'Musterstraße 1', hinweis: 'Bonusheft mitnehmen' },
      { start: `${tag(1)}T18:00:00+01:00`, titel: 'Elternabend', ort: 'Schule', offen: true },
      { start: tag(3), titel: 'Müllabfuhr (Papier)' },
    ],
    fristen: [
      { datum: tag(1), was: 'Kündigung Stromvertrag absenden', vorgang: 'Stromvertrag', prioritaet: 'DRINGEND', claudeLink: claude },
      { datum: tag(6), was: 'Rechnung Autowerkstatt bezahlen', vorgang: 'Auto', prioritaet: 'BALD' },
      { datum: tag(20), was: 'Antrag Wohngeld verlängern', vorgang: 'Behörden', prioritaet: 'SPAETER', errechnet: true },
    ],
    mails: [
      { absender: 'Hausverwaltung Beispiel', betreff: 'Ablesetermin Heizung', wasTun: 'Termin bestätigen oder Alternative nennen', entwurf: true, claudeLink: claude },
    ],
    anrufeSms: [
      { art: 'anruf', text: '09:12 verpasst: Praxis Dr. Beispiel – Rückruf nötig?' },
      { art: 'sms', text: 'Paketdienst: Zustellung heute 14–16 Uhr' },
      { art: 'erledigt', text: 'Versicherung angerufen (6 Min.) – Aufgabe vermutlich erledigt, bitte bestätigen' },
    ],
    aufgaben: [
      { was: 'Unterlagen für die Steuererklärung sammeln', vorgang: 'Steuern', prioritaet: 'BALD' },
      { was: 'Reifenwechsel-Termin vereinbaren', vorgang: 'Auto', prioritaet: 'SPAETER' },
    ],
    auffaellig: [
      '7 Anrufe von unbekannten Auslandsnummern – vermutlich Werbung/Betrug, nicht zurückrufen',
      'SMS „Ihr Paket wartet“ mit Link von einer Handynummer – Betrugsverdacht, nicht antippen',
    ],
    abgelegt: [
      { name: '2026-11 Gehaltsabrechnung November.pdf', ordner: '01 Finanzen › Einkommen & Rente' },
      { name: '2026-12-01 Werkstatt – Rechnung Inspektion.pdf', ordner: '06 Auto' },
    ],
    erledigt: ['12 neue Mails gelesen', '1 Frist in den Kalender eingetragen', '1 Antwort-Entwurf angelegt'],
    links: {},
  };
}
