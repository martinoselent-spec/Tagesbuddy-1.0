import { kalenderZuTerminen, pruefeAppDaten } from '../src/daten';
import { demoDaten } from '../src/demo';

describe('pruefeAppDaten', () => {
  it('liest ein vollständiges Beispiel und sortiert Fristen/Termine', () => {
    const d = pruefeAppDaten({
      version: 1,
      erstellt: '2026-12-04T06:41:00+01:00',
      fristen: [
        { datum: '2026-12-20', was: 'Später', prioritaet: 'spaeter' },
        { datum: '2026-12-09', was: 'Widerspruch', prioritaet: 'DRINGEND', errechnet: true, claude_link: 'https://claude.ai/new?q=abc' },
      ],
      termine: [
        { start: '2026-12-05T10:00:00+01:00', titel: 'B' },
        { start: '2026-12-04', titel: 'A ganztägig' },
      ],
      anrufe_sms: [{ art: 'sms', text: 'Paket kommt' }],
      mails: [{ absender: 'X', betreff: 'Y', was_tun: 'antworten', entwurf: true }],
      links: { notizen: 'https://docs.google.com/document/d/1/edit' },
    });
    expect(d.fristen.map((f) => f.was)).toEqual(['Widerspruch', 'Später']);
    expect(d.fristen[0]).toMatchObject({ prioritaet: 'DRINGEND', errechnet: true, claudeLink: 'https://claude.ai/new?q=abc' });
    expect(d.fristen[1].prioritaet).toBe('SPAETER');
    expect(d.termine[0].titel).toBe('A ganztägig');
    expect(d.anrufeSms[0].art).toBe('sms');
    expect(d.mails[0].wasTun).toBe('antworten');
    expect(d.links.notizen).toContain('docs.google.com');
  });

  it('verwirft unsichere Links und kaputte Einträge, statt abzustürzen', () => {
    const d = pruefeAppDaten({
      wichtig: ['Text', { text: 'Mit Link', link: 'javascript:alert(1)', claudeLink: 'https://evil.example/new?q=1' }, 42, null],
      fristen: [{ datum: '9.12.2026', was: 'falsches Datum' }, { datum: '2026-12-09' }],
      termine: [{ start: 'morgen', titel: 'x' }],
      aufgaben: ['Einfach als Text'],
      auffaellig: 'kein Array',
      links: { gedaechtnis: 'http://unsicher.example' },
    });
    expect(d.wichtig).toEqual([{ text: 'Text' }, { text: 'Mit Link', link: undefined, claudeLink: undefined }]);
    expect(d.fristen).toEqual([]);
    expect(d.termine).toEqual([]);
    expect(d.aufgaben).toEqual([{ was: 'Einfach als Text', prioritaet: 'SPAETER' }]);
    expect(d.auffaellig).toEqual([]);
    expect(d.links.gedaechtnis).toBeUndefined();
  });

  it('lehnt Nicht-Objekte ab', () => {
    expect(() => pruefeAppDaten([1, 2])).toThrow();
    expect(() => pruefeAppDaten('text')).toThrow();
  });

  it('akzeptiert die eigenen Demo-Daten unverändert', () => {
    const demo = demoDaten(new Date(2026, 11, 4, 8, 0));
    const d = pruefeAppDaten(JSON.parse(JSON.stringify(demo)));
    expect(d.fristen).toHaveLength(demo.fristen.length);
    expect(d.wichtig[0].claudeLink).toMatch(/^https:\/\/claude\.ai\/new\?q=/);
  });
});

describe('kalenderZuTerminen', () => {
  it('wandelt Google-Kalender-Ereignisse um und erkennt offene Einladungen', () => {
    const t = kalenderZuTerminen([
      { summary: 'Gespräch', start: { dateTime: '2026-12-05T10:30:00+01:00' }, location: 'Erfurt',
        attendees: [{ self: true, responseStatus: 'needsAction' }], htmlLink: 'https://calendar.google.com/x' },
      { summary: 'Abgesagt', status: 'cancelled', start: { date: '2026-12-05' } },
      { start: { date: '2026-12-04' } },
      'Müll',
    ]);
    expect(t).toEqual([
      { start: '2026-12-04', titel: '(ohne Titel)', ort: undefined, offen: false, link: undefined },
      { start: '2026-12-05T10:30:00+01:00', titel: 'Gespräch', ort: 'Erfurt', offen: true, link: 'https://calendar.google.com/x' },
    ]);
  });
});
