const WOCHENTAGE = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const WOCHENTAGE_LANG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

const zwei = (n: number) => String(n).padStart(2, '0');

/** Kalendertag (lokal) als Zahl, um Tagesabstände ohne Zeitzonenfehler zu rechnen. */
function tagNummer(d: Date): number {
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

/** JJJJ-MM-TT als lokales Datum (nicht UTC!). */
export function lokalesDatum(iso: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [j, m, t] = iso.split('-').map(Number);
    return new Date(j, m - 1, t);
  }
  return new Date(iso);
}

export function tageBis(iso: string, jetzt: Date = new Date()): number {
  return tagNummer(lokalesDatum(iso)) - tagNummer(jetzt);
}

export function inTagen(t: number): string {
  if (t < 0) return t === -1 ? 'seit gestern überfällig' : `seit ${-t} Tagen überfällig`;
  if (t === 0) return 'heute';
  if (t === 1) return 'morgen';
  return `in ${t} Tagen`;
}

export function datumKurz(iso: string): string {
  const d = lokalesDatum(iso);
  return `${WOCHENTAGE[d.getDay()]} ${zwei(d.getDate())}.${zwei(d.getMonth() + 1)}.`;
}

export function terminZeit(start: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(start)) return `${datumKurz(start)} ganztägig`;
  const d = new Date(start);
  return `${datumKurz(start)} ${zwei(d.getHours())}:${zwei(d.getMinutes())}`;
}

export function tagUeberschrift(jetzt: Date = new Date()): string {
  return `${WOCHENTAGE_LANG[jetzt.getDay()]}, ${jetzt.getDate()}. ${MONATE[jetzt.getMonth()]}`;
}

/** „vor 5 Min.“, „heute 06:41“, „gestern 06:39“, „02.12. 06:40“ */
export function standText(iso: string, jetzt: Date = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime()) || d.getTime() === 0) return 'unbekannt';
  const min = Math.round((jetzt.getTime() - d.getTime()) / 60_000);
  if (min >= 0 && min < 60) return min <= 1 ? 'gerade eben' : `vor ${min} Min.`;
  const uhr = `${zwei(d.getHours())}:${zwei(d.getMinutes())}`;
  const t = tagNummer(jetzt) - tagNummer(d);
  if (t === 0) return `heute ${uhr}`;
  if (t === 1) return `gestern ${uhr}`;
  return `${zwei(d.getDate())}.${zwei(d.getMonth() + 1)}. ${uhr}`;
}

/** Sind die Tagesbuddy-Daten von heute? (Der Lauf startet um 6:35.) */
export function istVeraltet(iso: string, jetzt: Date = new Date()): boolean {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) || tagNummer(jetzt) - tagNummer(d) >= 1;
}
