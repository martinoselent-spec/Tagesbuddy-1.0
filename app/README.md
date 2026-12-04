# Tagesbuddy – Android-App (Expo)

Die App zeigt dein Tagesbuddy-Briefing auf dem Handy: Wichtiges, Termine, Fristen
mit Countdown, Mails mit Handlungsbedarf, Anrufe & SMS, Aufgaben, Auffälliges und
neu Abgelegtes, jeweils mit dem Button **„💬 In Claude bearbeiten“**.

- **Aktualisiert sich beim Öffnen**, außerdem beim Zurückholen in den Vordergrund
  (wenn der letzte Stand älter als 2 Minuten ist), per **Button „⟳ Aktualisieren“**
  und durch **Herunterziehen der Liste**.
- **Termine kommen live** aus dem Google Kalender. Fristen, Aufgaben usw. stammen aus
  der Datei `Tagesbuddy – App-Daten.json`, die der Morgenlauf um 6:35 Uhr in deinen
  Drive-Ordner `Tagesbuddy` schreibt (Format: [`../vorlagen/app-daten.md`](../vorlagen/app-daten.md)).
  Gibt es die Datei noch nicht, zeigt die App den Text des neuesten Briefings.
- **Offline:** Der zuletzt geladene Stand bleibt auf dem Handy gespeichert.
- **Nur Lesezugriff** (`drive.readonly`, `calendar.readonly`). Die App ändert nichts
  in deinem Konto. Es gibt keinen Server dazwischen, die Daten gehen direkt von Google
  aufs Handy. Abmelden löscht den gespeicherten Stand.
- **Demo-Modus** mit erfundenen Beispieldaten, ohne Anmeldung.

> Die App analysiert nichts selbst. Neue Mails, Fristen und Ablage wertet die tägliche
> Tagesbuddy-Routine aus. „Aktualisieren“ holt den neuesten Stand davon und die
> aktuellen Termine.

---

## Einrichtung (einmalig, ca. 30–45 Minuten)

Du brauchst: einen PC mit [Node.js](https://nodejs.org) (LTS), ein kostenloses
[Expo-Konto](https://expo.dev/signup) und dein Google-Konto. Android Studio ist nicht
nötig, die App wird in der Expo-Cloud gebaut.

### 1. Projekt mit Expo verbinden

```bash
cd app
npm install
npx eas-cli@latest login        # mit deinem Expo-Konto
npx eas-cli@latest init         # legt das Projekt bei Expo an (trägt die projectId in app.json ein)
```

### 2. Signaturschlüssel erzeugen und SHA-1 ablesen

```bash
npx eas-cli@latest credentials -p android
```

Wähle das Build-Profil **preview** und lass **Expo einen neuen Keystore erzeugen**.
Anschließend zeigt der Befehl den **SHA-1-Fingerabdruck** an. Notieren, den brauchst
du in Schritt 3.

### 3. Google Cloud einrichten

Unter <https://console.cloud.google.com> (du kannst das Projekt der lokalen Variante
wiederverwenden):

1. **APIs aktivieren:** *Google Drive API* und *Google Calendar API*.
2. **Google Auth Platform → Zustimmungsbildschirm:** Zielgruppe *Extern*, App-Name
   `Tagesbuddy`, deine Gmail-Adresse als Kontakt. Unter **Datenzugriff** die Bereiche
   `…/auth/drive.readonly` und `…/auth/calendar.readonly` hinzufügen.
3. **Zielgruppe:** dich als Testnutzer eintragen und die App auf **„In Produktion“**
   stellen. ⚠️ Im Status „Test“ läuft die Anmeldung nach 7 Tagen ab.
4. **Clients → Client erstellen**, zweimal:
   - **Android:** Paketname `de.tagesbuddy.app`, SHA-1 aus Schritt 2.
   - **Webanwendung:** Name z. B. „Tagesbuddy App Web“. Die angezeigte **Client-ID**
     (`…apps.googleusercontent.com`) brauchst du in Schritt 4.

### 4. Client-ID bei Expo hinterlegen

Auf <https://expo.dev> → dein Projekt **tagesbuddy** → **Environment variables** →
*Add variable*:

| Name | Wert | Umgebung | Sichtbarkeit |
|---|---|---|---|
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Web-Client-ID aus Schritt 3 | **preview** | Plain text |

Die ID landet ohnehin in der App, sie ist kein Geheimnis. Bewusst steht sie aber nicht im
öffentlichen Repository.

### 5. APK bauen und installieren

```bash
npm run build:apk          # = npx eas-cli@latest build -p android --profile preview
```

Nach etwa 10–20 Minuten zeigt Expo einen **Link und QR-Code zur APK**. Öffne ihn auf
dem Handy, lade die Datei und installiere sie. Android fragt einmalig, ob Installationen
aus dieser Quelle erlaubt sind. Bestätigen.

### 6. Erste Anmeldung

App öffnen → **Mit Google anmelden** → dein Konto wählen. Google zeigt „Google hat
diese App nicht überprüft“. Tippe auf **Erweitert → Weiter zu Tagesbuddy**. Das ist
deine eigene App, die Warnung ist hier normal. Danach den Lesezugriff auf Drive und
Kalender erlauben.

---

## Fehlerbehebung

| Meldung | Ursache und Lösung |
|---|---|
| „DEVELOPER_ERROR“ | SHA-1 oder Paketname im **Android**-Client stimmt nicht. SHA-1 mit `eas credentials` prüfen und im Google-Client korrigieren. |
| „EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID fehlt im Build“ | Variable aus Schritt 4 fehlt oder hat die falsche Umgebung. Danach neu bauen. |
| „Fehlende Berechtigung“ / Fehler 403 | Bereiche in Schritt 3.2 fehlen oder wurden bei der Anmeldung abgelehnt. In der App abmelden und neu anmelden. |
| „Noch keine Tagesbuddy-Daten gefunden“ | Der Morgenlauf hat die App-Datei noch nicht geschrieben. Das passiert ab dem nächsten Lauf um 6:35 Uhr. |
| Briefing „nicht von heute“ (rot) | Vor 6:45 Uhr normal, sonst im Briefing-Postfach nachsehen, ob der Lauf geklappt hat. |
| Anmeldung nach einer Woche weg | App in der Google Cloud auf „In Produktion“ stellen (Schritt 3.3). |

## Neue Version installieren

Nach Änderungen am Code einfach erneut `npm run build:apk` ausführen und die neue APK
über die alte installieren. Anmeldung und gespeicherter Stand bleiben erhalten.

## Entwicklung

```bash
npm test            # Tests (Datenprüfung, Datumslogik, Laden mit Mocks)
npm run typecheck   # TypeScript
npm run lint        # ESLint (eslint-config-expo)
npx expo start --web   # Oberfläche im Browser ansehen, dort nur im Demo-Modus
```

| Datei | Aufgabe |
|---|---|
| `App.tsx` | Ablauf: Start, Anmeldung, Aktualisieren, Fehleranzeige |
| `src/components/Uebersicht.tsx` | Alle Abschnitte des Briefings |
| `src/laden.ts` | Drive-Datei + Kalender laden, Zwischenspeicher |
| `src/google.ts` | Google-Anmeldung (`@react-native-google-signin/google-signin`) und REST-Aufrufe |
| `src/daten.ts` | Strenge Prüfung der App-Daten (nur `https://`-Links, nur Claude-Links für Buttons) |
| `src/format.ts` | Datums- und Countdown-Texte auf Deutsch |
| `src/demo.ts` | Erfundene Beispieldaten |
