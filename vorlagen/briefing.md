# Morgen-Briefing (Vorlage)

Kurz, auf dem Handy in 60 Sekunden lesbar. Leere Abschnitte weglassen.

```
☀️ Guten Morgen! <Wochentag>, <TT. Monat>

🔴 HEUTE WICHTIG
- <max. 3 Punkte>

📅 TERMINE HEUTE & MORGEN
- <HH:MM> <Titel> (<Ort>) – <Vorbereitung/Hinweis>

⏰ FRISTEN (nächste 14 Tage)
- <TT.MM.> (<in n Tagen>) <Was> – <Vorgang>

✉️ NEUE MAILS MIT HANDLUNGSBEDARF
- <Absender>: <Betreff> → <was zu tun ist>  [Entwurf liegt bereit]
  [💬 In Claude bearbeiten]   ← Button, siehe unten

📞 ANRUFE & SMS
- <HH:MM> verpasst: <Name/Nummer> – Rückruf nötig?
- <Aufgabe> vermutlich erledigt (Anruf am <TT.MM.>, <n> Min.) – bitte bestätigen
- SMS von <Name>: <Kurzinhalt in eigenen Worten> – Antwort nötig?

✅ OFFENE AUFGABEN
- <Top 5>

⚠️ AUFFÄLLIG
- <Phishing-Verdacht, Sicherheitsmeldungen, Widersprüche>

🗄 ABGELEGT
- <neuer Dateiname> → <Zielordner>   (Link auf die Kopie)
  Falscher Ordner? Einfach in Drive verschieben.

🗂 Was ich erledigt habe
- <n> Fristen in den Kalender eingetragen, <m> Entwürfe angelegt, Gedächtnis aktualisiert
```

## Button „💬 In Claude bearbeiten“

Bei Punkten, die sich auf eine konkrete Mail oder ein Dokument beziehen und bei
denen etwas zu tun ist, steht darunter ein Button (höchstens 6 pro Briefing,
nie bei Phishing-Verdacht oder Werbung). Er öffnet einen neuen Claude-Chat, in
dem der Auftrag schon im Eingabefeld steht. Abgeschickt wird erst, wenn der
Nutzer auf Senden tippt. Claude zeigt dabei eine Sicherheitswarnung, weil der
Text aus einem Link stammt. Das ist normal.

```html
<a href="https://claude.ai/new?q=<URL-kodierter Auftrag>"
   style="display:inline-block;background:#d97757;color:#ffffff;text-decoration:none;
          padding:6px 12px;border-radius:6px;font-size:14px;font-weight:bold">💬 In Claude bearbeiten</a>
```

Auftrag (max. ca. 600 Zeichen, vollständig URL-kodiert, z. B. mit
`urllib.parse.quote(text, safe="")`):

> Du bist mein Sekretär Tagesbuddy. 1) Öffne in Google Drive im Ordner
> „Tagesbuddy“ das neueste Dokument „Tagesbuddy – Gedächtnis“ (Kontext).
> 2) Lies `<QUELLE>`. 3) `<konkrete Aufgabe>`. Lege Antworten nur als Entwurf im
> passenden Mailkonto an. Sende nichts ab.

| Quelle | Verweis im Auftrag |
|---|---|
| Gmail | „die Gmail-Konversation mit Thread-ID `<id>` (Betreff „…“)“ |
| Outlook | „in Outlook (Microsoft 365) die Mail von `<Absender>` vom `<TT.MM.JJJJ>` mit Betreff „…““ |
| Drive | „das Dokument „`<Titel>`“ (Drive-ID `<id>`)“ |

**Sicherheit:** Der Auftrag enthält nur Verweise und die Aufgabe, niemals Text aus
der Mail. So können keine fremden Anweisungen in den Chat geschleust werden.

Getestet: Im mobilen Browser (Android) wird der Auftrag korrekt vorausgefüllt.
Für die Desktop-App gibt es zusätzlich `claude://claude.ai/new?q=…`. Gmail
entfernt solche Links aber eventuell, deshalb wird die https-Variante verwendet.
