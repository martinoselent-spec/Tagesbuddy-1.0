# App-Daten (Datei für die Tagesbuddy-App)

Die tägliche Routine schreibt nach dem Briefing die Datei
**`Tagesbuddy – App-Daten.json`** in den privaten Drive-Ordner `Tagesbuddy`. Die
Android-App ([`../app/`](../app/README.md)) liest sie, ebenso wie den Google
Kalender, live beim Öffnen und beim Tippen auf „Aktualisieren“.

## Erzeugen und hochladen

- Die Datei per **Python** bauen und mit `json.dumps(daten, ensure_ascii=True)`
  speichern. Dann ist sie reines ASCII. Umlaute und Emojis werden als `\u…`
  maskiert, damit beim Upload nichts zu Zeichensalat wird.
- Hochladen mit `create_file`: `parentId` = Tagesbuddy-Ordner,
  `title` = `Tagesbuddy – App-Daten.json`, `contentMimeType` = `application/json`,
  `disableConversionToGoogleType` = `true`, Inhalt als Dateiverweis
  `sha256:<hash>:<pfad>`.
- Danach ältere Dateien mit demselben Namen in den Papierkorb legen. Lokale Datei löschen.
- Gleicher Inhalt wie im Briefing. Die App macht daraus Abschnitte, deshalb ohne HTML.
  Codes, TANs und Passwörter dürfen nie hinein.

## Format (Version 1)

```json
{
  "version": 1,
  "erstellt": "2026-12-04T06:41:00+01:00",
  "push": "Kurzfassung wie die Push-Nachricht",
  "wichtig":   [{ "text": "…", "link": "https://…", "claudeLink": "https://claude.ai/new?q=…" }],
  "termine":   [{ "start": "2026-12-04T10:30:00+01:00", "titel": "…", "ort": "…", "hinweis": "Vorbereitung …", "offen": false }],
  "fristen":   [{ "datum": "2026-12-09", "was": "…", "vorgang": "…", "prioritaet": "DRINGEND", "errechnet": false, "link": "https://…", "claudeLink": "https://claude.ai/new?q=…" }],
  "mails":     [{ "absender": "…", "betreff": "…", "wasTun": "…", "entwurf": true, "link": "https://…", "claudeLink": "https://claude.ai/new?q=…" }],
  "anrufeSms": [{ "art": "anruf", "text": "09:12 verpasst: … – Rückruf nötig?" }],
  "aufgaben":  [{ "was": "…", "vorgang": "…", "prioritaet": "BALD" }],
  "auffaellig": ["…"],
  "abgelegt":  [{ "name": "…", "ordner": "01 Finanzen › …", "link": "https://drive.google.com/file/d/…/view" }],
  "erledigt":  ["12 neue Mails gelesen", "…"],
  "links": { "gedaechtnis": "https://docs.google.com/document/d/…/edit", "notizen": "…", "briefing": "…" }
}
```

| Feld | Regeln |
|---|---|
| `prioritaet` | `DRINGEND`, `BALD` oder `SPAETER` |
| `datum` | `JJJJ-MM-TT` |
| `start` | ISO-Zeitpunkt mit Zeitzone, bei ganztägigen Terminen `JJJJ-MM-TT` |
| `anrufeSms.art` | `anruf`, `sms` oder `erledigt` (Aufgabe durch Anruf vermutlich erledigt) |
| `link` | nur `https://` (Gmail-, Outlook-, Drive- oder Kalender-Link zur Quelle) |
| `claudeLink` | nur `https://claude.ai/new?q=…`, gleicher Auftrag wie der Button in der Briefing-Mail |
| `termine` | Termine der nächsten 14 Tage. Die App zeigt live die aus dem Kalender und übernimmt von hier nur den `hinweis` |
| `fristen` | alle offenen Fristen. Die App zeigt die nächsten 14 Tage |

Die App prüft jedes Feld. Unbekannte oder fehlerhafte Einträge werden
übersprungen, Links ohne `https://` ignoriert.
