/* eslint-disable import/first, @typescript-eslint/no-require-imports -- Jest-Mocks müssen vor den Importen stehen */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

jest.mock('../src/google', () => ({
  neuesteDatei: jest.fn(),
  neuesteMitPrefix: jest.fn(),
  dateiInhalt: jest.fn(),
  docAlsText: jest.fn(),
  kalenderEreignisse: jest.fn(),
}));

import { ausCache, frischLaden } from '../src/laden';

const mockGoogle = jest.requireMock('../src/google') as Record<
  'neuesteDatei' | 'neuesteMitPrefix' | 'dateiInhalt' | 'docAlsText' | 'kalenderEreignisse', jest.Mock>;

const jetzt = new Date(2026, 11, 4, 8, 0);

beforeEach(() => {
  Object.values(mockGoogle).forEach((m) => m.mockReset());
  mockGoogle.kalenderEreignisse.mockResolvedValue([{ summary: 'Termin', start: { dateTime: '2026-12-04T10:30:00+01:00' } }]);
});

it('lädt App-Daten und Kalender und speichert sie zwischen', async () => {
  mockGoogle.neuesteDatei.mockResolvedValue({ id: 'd1', modifiedTime: 'x' });
  mockGoogle.dateiInhalt.mockResolvedValue(JSON.stringify({ erstellt: '2026-12-04T06:41:00+01:00', fristen: [{ datum: '2026-12-09', was: 'Frist', prioritaet: 'DRINGEND' }] }));
  const a = await frischLaden(jetzt);
  expect(mockGoogle.neuesteDatei).toHaveBeenCalledWith('Tagesbuddy – App-Daten.json');
  expect(a.daten?.fristen[0].was).toBe('Frist');
  expect(a.liveTermine?.[0].titel).toBe('Termin');
  expect(a.warnungen).toEqual([]);
  const c = await ausCache();
  expect(c?.quelle).toBe('cache');
  expect(c?.daten?.fristen[0].was).toBe('Frist');
});

it('fällt auf das neueste Briefing-Dokument zurück, wenn es noch keine App-Daten gibt', async () => {
  mockGoogle.neuesteDatei.mockResolvedValue(null);
  mockGoogle.neuesteMitPrefix.mockResolvedValue({ id: 'b1', name: 'Briefing 2026-12-04' });
  mockGoogle.docAlsText.mockResolvedValue('Hallo! Freitag …');
  const a = await frischLaden(jetzt);
  expect(a.daten).toBeNull();
  expect(a.briefingText).toContain('Freitag');
});

it('zeigt Teilfehler als Warnung und bricht nur ab, wenn alles scheitert', async () => {
  mockGoogle.neuesteDatei.mockResolvedValue({ id: 'd1', modifiedTime: 'x' });
  mockGoogle.dateiInhalt.mockResolvedValue('{kaputt');
  const a = await frischLaden(jetzt);
  expect(a.warnungen[0]).toMatch(/kein gültiges JSON/);
  expect(a.liveTermine).toHaveLength(1);

  mockGoogle.kalenderEreignisse.mockRejectedValue(new Error('offline'));
  await expect(frischLaden(jetzt)).rejects.toThrow(/offline/);
});
