# Routine: Morgen-Briefing (täglich 5:20 Europe/Berlin, Briefing gegen 5:30)

Diese Datei beschreibt, was die geplante Aufgabe jeden Morgen tut. Der Text der
geplanten Aufgabe selbst ist eine Kopie dieser Schritte, ergänzt um die private
E-Mail-Adresse des Nutzers. Die Adresse steht absichtlich **nicht** hier, weil
das Repo öffentlich ist. Es gelten immer die Regeln aus [`../CLAUDE.md`](../CLAUDE.md).

## 0. Vorbereitung
- Heutiges Datum und Uhrzeit in Europe/Berlin bestimmen.
- In Google Drive den Ordner `Tagesbuddy` suchen (`title = 'Tagesbuddy'`,
  Ordner-MIME-Typ). Falls er fehlt: anlegen, darin den Unterordner `Briefings`
  und ein leeres Google Doc `Tagesbuddy – Meine Notizen` anlegen.
- `Tagesbuddy – Gedächtnis` lesen (neueste Version). Daraus übernehmen:
  „Zuletzt verarbeitet“, offene Aufgaben, Fristen, Vorgänge, Personen.
- `Tagesbuddy – Meine Notizen` lesen. Neue Einträge seit dem letzten Lauf
  werden Aufgaben/Fristen. Das Dokument selbst nie verändern.

## 1. Einsammeln (nur lesen)
Zeitraum: seit „Zuletzt verarbeitet“ minus 1 Tag Überlappung (beim ersten Lauf:
letzte 14 Tage). Bereits bekannte Vorgänge über Betreff, Absender und Datum
erkennen und nicht doppelt anlegen.

- **Gmail:** `in:inbox after:JJJJ/MM/TT -category:promotions -category:social`.
  Relevante Threads mit `get_thread` vollständig lesen.
- **Outlook:** `outlook_email_search` mit `afterDateTime`, Seiten durchblättern.
  Relevante Mails mit `read_resource` lesen.
- **Google Kalender:** Termine heute bis +14 Tage. Offene Einladungen
  (`responseStatus = needsAction`) merken.
- **Outlook-Kalender:** Termine heute bis +14 Tage.
- **Anrufliste (Handy):** Die Android-App „SMS Backup & Restore“ sichert die
  Anrufliste regelmäßig als `calls-<Zeitstempel>.xml` nach Google Drive. Die
  neueste Datei mit `download_file_content` holen (zu groß für
  `read_file_content`) und lokal mit Python auswerten. Format:
  `<call number duration(s) date(Unix-ms) type contact_name>`, `type`:
  1 eingehend, 2 ausgehend, 3 verpasst, 4 Mailbox, 5 abgelehnt, 6 blockiert.
  Auswerten:
  - verpasste wichtige Anrufe (Behörde, Gericht, Kanzlei, Arzt, bekannte Kontakte), Hinweis „Rückruf nötig?“
  - ausgehende Anrufe, die eine offene Aufgabe erledigen; die Aufgabe als „vermutlich erledigt“ markieren
  - unbekannte Auslandsnummern nur als Anzahl unter ⚠️ (vermutlich Werbung/Betrug)
  Die komplette Liste nie ins Gedächtnis kopieren.
- **SMS/MMS (Handy):** Gleiche App, Dateien `sms-<Zeitstempel>.xml`. Format:
  `<sms address date type(1 empfangen/2 gesendet) body contact_name>`; MMS-Text
  steht in `<parts><part ct="text/plain" text=…>`. Relevant sind:
  - Termine und Terminänderungen, die als „📌 Erinnerung“ in den Kalender kommen
  - Fristen und Zahlungsaufforderungen von bekannten Absendern
  - unbeantwortete persönliche Nachrichten, Hinweis „Antwort nötig?“
  - **Smishing**, also falsche Bank-, Paket- oder Behörden-SMS mit Link, mit deutlicher Warnung unter ⚠️

  Ignorieren: TAN-, OTP- und Bestätigungscodes, Mailbox-Hinweise („Anruf-Info“), Werbung und
  Kreditangebote. **Codes, TANs und Passwörter nie übernehmen.** Für SMS gibt es
  keine Entwürfe und keine Buttons. Heruntergeladene Kopien nach der Auswertung löschen.
- **Google Drive:** in letzter Zeit geänderte Dateien (`list_recent_files`).
  Nur Dokumente mit möglichen Fristen lesen (Bescheide, Verträge, Widersprüche,
  Rechnungen, Schreiben von Behörden, Gerichten oder Anwälten).

## 2. Auswerten
Für jede relevante Information festhalten:
- Art: Frist / Aufgabe / Termin / Info / ⚠️ Auffällig
- Was genau, bis wann (Datum; bei errechneten Fristen „(errechnet)“), Quelle
  (Konto + Absender + Betreff + Link), Priorität [DRINGEND]/[BALD]/[SPÄTER]
- Vorgang (z. B. „Anwalt – Verfahren“, „Mobilfunkvertrag“), damit
  zusammengehörige Mails gebündelt werden.

Erledigtes erkennen: Wenn eine gesendete Mail, ein Kalendereintrag oder eine
Notiz zeigt, dass eine Aufgabe erledigt ist, diese als erledigt markieren.

## 3. Handeln (nur erlaubte Aktionen)
**Pflicht und zuerst:** Die Ablage-Schritte 4, 4b und 4c laufen in **jedem** Lauf vor
allen anderen Schritten. Sie dürfen nicht übersprungen oder „auf den nächsten Lauf“
verschoben werden. Gibt es markierte Mails, werden in jedem Lauf welche abgelegt.
Nur ein technischer Fehler erlaubt einen Abbruch, mit Grund unter ⚠️. Als erledigt
gilt nur, was eine Tool-Antwort bestätigt hat.

1. **Fristen → Google Kalender:** Für jede neue Frist mit Datum zuerst per
   `search_events` nach `⏰ Frist` + Stichwort suchen, damit nichts doppelt
   angelegt wird. Fehlt sie, einen ganztägigen Termin anlegen:
   - Titel: `⏰ Frist: <kurz, was zu tun ist>`
   - Beschreibung: Quelle + Link + was zu tun ist + „angelegt von Tagesbuddy“
   - Erinnerungen (`overrideReminders`): Popup und E-Mail 3 Tage vorher
     (4320 min) und 1 Tag vorher (1440 min)
   - `availability`: `AVAILABILITY_FREE`, keine Teilnehmer
2. **Termine aus Mails**, die noch nicht im Kalender stehen: als
   `📌 Erinnerung: …` mit Uhrzeit anlegen (keine Teilnehmer, keine Einladungen).
3. **Antwort-Entwürfe:** Nur wenn eine Mail eindeutig eine Antwort vom Nutzer
   erwartet: Entwurf im selben Konto anlegen (Gmail `create_draft` bzw.
   Outlook `outlook_create_reply_draft`). Kurz, höflich, Sie-Form, mit
   Platzhaltern `[…]` für alles, was der Nutzer selbst entscheiden muss.
   **Niemals absenden.**
4. **Markierte Mails ablegen:** Der Nutzer markiert Mails in Gmail mit dem Label
   **„Ablegen“** oder verschiebt sie in Outlook in den Ordner **„Ablegen“**. Pro Mail
   (höchstens 10 pro Lauf, älteste zuerst):
   - Die Mail wird als **PDF** gespeichert, mit Kopfblock (Von, An, Datum, Betreff,
     Anhänge). Das macht [`../werkzeuge/mail_als_pdf.js`](../werkzeuge/mail_als_pdf.js)
     (Node + Playwright, **ohne JavaScript und ohne Netzwerk**, damit keine Zählpixel
     geladen werden).
   - **Anhänge** werden als Originaldateien gespeichert: Gmail mit
     `download_gmail_attachment`, Outlook mit `read_resource` und `?as=file`. Eingebettete
     Logos und `.ics`-Dateien werden ausgelassen.
   - Alles landet im passenden Ordner der sortierten Ablage, mit gemeinsamer Vorsilbe
     `JJJJ-MM-TT <Absender> – <Betreff>`, damit es beieinander liegt.
   - Erst nach erfolgreichem Upload: in Gmail Label „Ablegen“ gegen „Abgelegt“ tauschen,
     in Outlook die Kategorie „Abgelegt“ ergänzen (nicht verschieben). Bei Fehlern
     bleibt die Markierung, und das Briefing nennt den Grund unter ⚠️.
4b. **Ablage:** Neue Dokumente werden als **Kopie** in die bestehende sortierte
   Ablage des Nutzers in Drive gelegt (höchstens 15 pro Lauf). Originale werden nie
   verschoben, umbenannt oder gelöscht.
   - Quellen:
     - neue Drive-Dateien, z. B. Scans, PDFs und Fotos von Dokumenten (keine privaten Fotos,
       keine Handy-Backups, nichts aus dem Tagesbuddy-Ordner)
     - Anhänge relevanter Gmail-Mails als Originaldatei (`download_gmail_attachment`, dann
       `create_file` mit Dateiverweis)
     - wichtige Outlook-Anhänge: Der Connector liefert nur Text, sie werden deshalb als
       „(Textfassung aus Outlook)“ abgelegt
   - Ziel: der tiefste passende Unterordner, im Zweifel „Sonstiges“. Archiv-, Dubletten- und
     Telefon-Ordner sind tabu, neue Ordner werden nicht angelegt.
   - Name: `JJJJ-MM-TT <Absender/Art> – <Inhalt kurz>.<Endung>`, ohne Steuer-ID,
     Kontonummern o. Ä.
   - Doppelte vermeiden: gleicher Name, gleiche Größe oder Eintrag im
     Gedächtnis-Abschnitt „8. ABGELEGT“ bedeutet überspringen.
   - Im Briefing steht jede Kopie im Abschnitt „🗄 Abgelegt“ mit Link und Zielordner.
4c. **NAS-Kopie:** Jede Datei, die in diesem Lauf neu in der Ablage gelandet ist
   (Mail-PDFs, Anhänge, Dokument-Kopien), wird zusätzlich mit demselben Namen in den
   OneDrive-Ordner **„NAS-Inbox“** hochgeladen (`sharepoint_upload_file`, höchstens
   10 MB pro Datei, vorhandene Dateien werden nicht überschrieben). Das NAS des Nutzers
   holt diesen Ordner nach `/Inbox`. Eine Cloud-Sitzung kommt nicht ins Heimnetz. NAS
   ohne eigene OneDrive-Synchronisation (z. B. Buffalo LinkStation 200er): Ein Windows-PC mit
   OneDrive-App kopiert neue Dateien alle 15 Minuten aufs NAS, siehe
   [`../werkzeuge/nas_inbox.ps1`](../werkzeuge/nas_inbox.ps1). Wichtig: Heruntergeladene Dateien vor dem Upload in einen
   eigenen Arbeitsordner kopieren, denn Dateiverweise auf den Ordner mit den
   Tool-Ergebnissen werden abgelehnt.
   - „NAS: ja“ im Gedächtnis nur setzen, wenn die Antwort „File uploaded“ oder
     „existiert schon“ lautet. Sonst „NAS: nein“. Diese Einträge holt jeder Lauf nach
     (höchstens 20). Das Briefing nennt die genaue Zahl hochgeladener und
     fehlgeschlagener Dateien.
5. **Gedächtnis aktualisieren:** Neues Google Doc `Tagesbuddy – Gedächtnis` im
   Ordner `Tagesbuddy` nach [`../vorlagen/gedaechtnis.md`](../vorlagen/gedaechtnis.md)
   anlegen (Text-Upload, **ohne 4-Byte-Emojis**). Danach die vorherige Version
   in den Papierkorb legen.
6. **Briefing archivieren:** Google Doc `Briefing JJJJ-MM-TT` im Unterordner
   `Briefings` anlegen.

## 4. Benachrichtigen
- **E-Mail an den Nutzer selbst** (Gmail `send_message`, nur an die eigene
  Adresse) mit dem Briefing nach [`../vorlagen/briefing.md`](../vorlagen/briefing.md)
  als `htmlBody`, mit Buttons „💬 In Claude bearbeiten“ bei Punkten mit Quelle
  (Aufbau siehe Vorlage). Betreff: `☀️ Tagesbuddy <Wochentag, TT.MM.>: <n> dringend, <m> Fristen`
- **Push:** Wenn es [DRINGEND]-Punkte gibt, den letzten Satz der Antwort so formulieren,
  dass er als Push-Nachricht taugt, z. B. „🔴 Heute: Anwaltstermin 10:30;
  Frist Widerspruch morgen“.

## 5. Abschluss
Kurze Zusammenfassung als Antwort: was gelesen, was angelegt (Kalender,
Entwürfe, Dokumente), was auffällig war. Keine privaten Inhalte ins Repo
committen.
