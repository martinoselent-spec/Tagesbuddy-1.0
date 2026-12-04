import AsyncStorage from '@react-native-async-storage/async-storage';
import { kalenderZuTerminen, pruefeAppDaten } from './daten';
import { dateiInhalt, docAlsText, kalenderEreignisse, neuesteDatei, neuesteMitPrefix } from './google';
import type { Anzeige } from './types';

export const APP_DATEN_NAME = 'Tagesbuddy – App-Daten.json';
const CACHE_KEY = 'tagesbuddy.anzeige.v1';

/**
 * Lädt alles frisch aus Google:
 * 1. „Tagesbuddy – App-Daten.json“ (vom morgendlichen Lauf),
 *    falls noch nicht vorhanden: das neueste „Briefing JJJJ-MM-TT“ als Text,
 * 2. Termine der nächsten 7 Tage live aus dem Google Kalender.
 * Teilfehler werden als Warnung angezeigt, statt alles abzubrechen.
 */
export async function frischLaden(jetzt: Date = new Date()): Promise<Anzeige> {
  const warnungen: string[] = [];
  const anzeige: Anzeige = { daten: null, geladen: jetzt.toISOString(), quelle: 'drive', warnungen };

  const [datenErg, kalErg] = await Promise.allSettled([
    (async () => {
      const datei = await neuesteDatei(APP_DATEN_NAME);
      if (datei) return { daten: pruefeAppDaten(JSON.parse(await dateiInhalt(datei.id))) };
      const briefing = await neuesteMitPrefix('Briefing ');
      if (briefing) return { briefingText: await docAlsText(briefing.id) };
      return {};
    })(),
    (async () => {
      const von = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate());
      const bis = new Date(von.getTime() + 8 * 86_400_000);
      return kalenderZuTerminen(await kalenderEreignisse(von, bis));
    })(),
  ]);

  if (datenErg.status === 'fulfilled') {
    anzeige.daten = datenErg.value.daten ?? null;
    anzeige.briefingText = datenErg.value.briefingText;
    if (!anzeige.daten && !anzeige.briefingText) {
      warnungen.push('Noch keine Tagesbuddy-Daten in Google Drive gefunden. Sie entstehen beim nächsten Morgenlauf.');
    }
  } else {
    warnungen.push(`Tagesbuddy-Daten nicht ladbar: ${fehlertext(datenErg.reason)}`);
  }
  if (kalErg.status === 'fulfilled') anzeige.liveTermine = kalErg.value;
  else warnungen.push(`Kalender nicht ladbar: ${fehlertext(kalErg.reason)}`);

  if (datenErg.status === 'rejected' && kalErg.status === 'rejected') {
    throw new Error(warnungen.join('\n'));
  }
  await speichern(anzeige);
  return anzeige;
}

function fehlertext(e: unknown): string {
  if (e instanceof SyntaxError) return 'Datei ist kein gültiges JSON.';
  return e instanceof Error ? e.message : String(e);
}

export async function ausCache(): Promise<Anzeige | null> {
  try {
    const roh = await AsyncStorage.getItem(CACHE_KEY);
    if (!roh) return null;
    const a = JSON.parse(roh) as Anzeige;
    return { ...a, daten: a.daten ? pruefeAppDaten(a.daten) : null, quelle: 'cache', warnungen: [] };
  } catch {
    return null;
  }
}

async function speichern(a: Anzeige) {
  try {
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(a));
  } catch {
    // Zwischenspeicher ist nur Komfort – Fehler ignorieren.
  }
}

export async function cacheLoeschen() {
  try {
    await AsyncStorage.removeItem(CACHE_KEY);
  } catch {
    /* egal */
  }
}
