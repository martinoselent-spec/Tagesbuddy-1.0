import { Platform } from 'react-native';
import {
  GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes,
} from '@react-native-google-signin/google-signin';

/** Nur LESE-Rechte: Die App ändert nichts in Drive oder im Kalender. */
export const SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/calendar.readonly',
];

export const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';
export const googleVerfuegbar = Platform.OS === 'android' || Platform.OS === 'ios';

let konfiguriert = false;
function konfigurieren() {
  if (konfiguriert || !googleVerfuegbar) return;
  GoogleSignin.configure({ webClientId: WEB_CLIENT_ID || undefined, scopes: SCOPES });
  konfiguriert = true;
}

export interface Konto { email: string; name: string | null }

/** Stille Anmeldung beim App-Start (ohne Dialog), falls schon einmal angemeldet. */
export async function stillAnmelden(): Promise<Konto | null> {
  if (!googleVerfuegbar) return null;
  konfigurieren();
  try {
    const r = await GoogleSignin.signInSilently();
    return r.type === 'success' ? { email: r.data.user.email, name: r.data.user.name } : null;
  } catch {
    return null;
  }
}

export async function anmelden(): Promise<Konto | null> {
  konfigurieren();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  try {
    const r = await GoogleSignin.signIn();
    if (!isSuccessResponse(r)) return null;
    // Falls bei einer früheren Anmeldung nicht alle Rechte erteilt wurden:
    const fehlend = SCOPES.filter((s) => !r.data.scopes.includes(s));
    if (fehlend.length) await GoogleSignin.addScopes({ scopes: fehlend });
    return { email: r.data.user.email, name: r.data.user.name };
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.IN_PROGRESS) return null;
    throw new Error(anmeldeFehler(e));
  }
}

export async function abmelden(): Promise<void> {
  if (googleVerfuegbar) await GoogleSignin.signOut();
}

function anmeldeFehler(e: unknown): string {
  if (isErrorWithCode(e)) {
    if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) return 'Google Play-Dienste fehlen oder sind veraltet.';
    if (e.code === '10' || /DEVELOPER_ERROR/i.test(e.message)) {
      return 'Google-Anmeldung falsch eingerichtet (DEVELOPER_ERROR): Paketname oder SHA-1 im Android-Client der Google Cloud Console prüfen – siehe Anleitung.';
    }
    return `Anmeldung fehlgeschlagen (${e.code}).`;
  }
  return 'Anmeldung fehlgeschlagen.';
}

// ------------------------------------------------------------------ REST-Aufrufe
async function token(): Promise<string> {
  const t = await GoogleSignin.getTokens();
  return t.accessToken;
}

/** GET auf eine Google-API; bei abgelaufenem Token einmal neu versuchen. */
export async function googleGet(url: string, alsText = false): Promise<any> {
  let t = await token();
  let r = await fetch(url, { headers: { Authorization: `Bearer ${t}` } });
  if (r.status === 401) {
    await GoogleSignin.clearCachedAccessToken(t);
    t = await token();
    r = await fetch(url, { headers: { Authorization: `Bearer ${t}` } });
  }
  if (!r.ok) {
    const info = await r.text().catch(() => '');
    if (r.status === 403 && /insufficient|scope/i.test(info)) {
      throw new Error('Fehlende Berechtigung für Drive/Kalender. Bitte abmelden und neu anmelden.');
    }
    throw new Error(`Google antwortet mit Fehler ${r.status}.`);
  }
  return alsText ? r.text() : r.json();
}

const DRIVE = 'https://www.googleapis.com/drive/v3/files';

/** Neueste nicht gelöschte Datei mit genau diesem Namen. */
export async function neuesteDatei(name: string, mimeType?: string): Promise<{ id: string; modifiedTime: string } | null> {
  const n = name.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  let q = `name = '${n}' and trashed = false`;
  if (mimeType) q += ` and mimeType = '${mimeType}'`;
  const url = `${DRIVE}?q=${encodeURIComponent(q)}&orderBy=modifiedTime%20desc&pageSize=1&fields=files(id,modifiedTime)`;
  const r = await googleGet(url);
  return r.files?.[0] ?? null;
}

/** Neueste Datei, deren Name so beginnt (z. B. „Briefing “). */
export async function neuesteMitPrefix(prefix: string): Promise<{ id: string; name: string } | null> {
  const q = `name contains '${prefix.replace(/'/g, "\\'")}' and trashed = false and mimeType = 'application/vnd.google-apps.document'`;
  const url = `${DRIVE}?q=${encodeURIComponent(q)}&orderBy=createdTime%20desc&pageSize=5&fields=files(id,name)`;
  const r = await googleGet(url);
  return (r.files ?? []).find((f: { name: string }) => f.name.startsWith(prefix)) ?? null;
}

export const dateiInhalt = (id: string) => googleGet(`${DRIVE}/${id}?alt=media`, true) as Promise<string>;
export const docAlsText = (id: string) =>
  googleGet(`${DRIVE}/${id}/export?mimeType=${encodeURIComponent('text/plain')}`, true) as Promise<string>;

export async function kalenderEreignisse(von: Date, bis: Date): Promise<unknown[]> {
  const p = new URLSearchParams({
    timeMin: von.toISOString(), timeMax: bis.toISOString(), singleEvents: 'true',
    orderBy: 'startTime', maxResults: '50',
  });
  const r = await googleGet(`https://www.googleapis.com/calendar/v3/calendars/primary/events?${p}`);
  return r.items ?? [];
}
