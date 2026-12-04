import { inTagen, istVeraltet, lokalesDatum, standText, tageBis, tagUeberschrift, terminZeit } from '../src/format';

const jetzt = new Date(2026, 11, 4, 8, 15); // Fr, 04.12.2026 08:15 (lokal)

describe('Datumsfunktionen', () => {
  it('rechnet Tage bis zu einer Frist im lokalen Kalender', () => {
    expect(tageBis('2026-12-04', jetzt)).toBe(0);
    expect(tageBis('2026-12-05', jetzt)).toBe(1);
    expect(tageBis('2026-12-09', jetzt)).toBe(5);
    expect(tageBis('2026-12-03', jetzt)).toBe(-1);
    expect(tageBis('2027-01-01', jetzt)).toBe(28);
  });

  it('formuliert Abstände', () => {
    expect([inTagen(0), inTagen(1), inTagen(5), inTagen(-1), inTagen(-3)])
      .toEqual(['heute', 'morgen', 'in 5 Tagen', 'seit gestern überfällig', 'seit 3 Tagen überfällig']);
  });

  it('liest JJJJ-MM-TT als lokalen Tag (nicht UTC)', () => {
    const d = lokalesDatum('2026-12-09');
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 11, 9, 0]);
  });

  it('zeigt Termine und Überschrift auf Deutsch', () => {
    expect(terminZeit('2026-12-09')).toBe('Mi 09.12. ganztägig');
    expect(tagUeberschrift(jetzt)).toBe('Freitag, 4. Dezember');
  });

  it('beschreibt den Stand verständlich', () => {
    expect(standText(new Date(2026, 11, 4, 8, 14).toISOString(), jetzt)).toBe('gerade eben');
    expect(standText(new Date(2026, 11, 4, 7, 55).toISOString(), jetzt)).toBe('vor 20 Min.');
    expect(standText(new Date(2026, 11, 4, 6, 41).toISOString(), jetzt)).toBe('heute 06:41');
    expect(standText(new Date(2026, 11, 3, 6, 39).toISOString(), jetzt)).toBe('gestern 06:39');
    expect(standText(new Date(2026, 11, 1, 6, 40).toISOString(), jetzt)).toBe('01.12. 06:40');
    expect(standText('kaputt', jetzt)).toBe('unbekannt');
  });

  it('erkennt veraltete Briefings', () => {
    expect(istVeraltet(new Date(2026, 11, 4, 6, 41).toISOString(), jetzt)).toBe(false);
    expect(istVeraltet(new Date(2026, 11, 3, 6, 41).toISOString(), jetzt)).toBe(true);
  });
});
