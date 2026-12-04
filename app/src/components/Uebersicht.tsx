import { StyleSheet, Text, View } from 'react-native';
import type { Anzeige, Termin } from '../types';
import { datumKurz, inTagen, tageBis, terminZeit } from '../format';
import { useFarben } from '../theme';
import { Abschnitt, Leer, PrioMarke, Zeile, oeffnen } from './Bausteine';

/** Alle Abschnitte des Briefings – leere Abschnitte werden ausgelassen. */
export function Uebersicht({ anzeige, jetzt }: { anzeige: Anzeige; jetzt: Date }) {
  const f = useFarben();
  const d = anzeige.daten;

  // Termine: live aus dem Kalender bevorzugen, Hinweise aus dem Briefing dazumischen.
  const termine: Termin[] = (anzeige.liveTermine ?? d?.termine ?? [])
    .filter((t) => tageBis(t.start.slice(0, 10), jetzt) >= 0)
    .map((t) => {
      const ausBriefing = d?.termine.find((b) => b.start.slice(0, 16) === t.start.slice(0, 16));
      return ausBriefing?.hinweis ? { ...t, hinweis: ausBriefing.hinweis } : t;
    });
  const heuteMorgen = termine.filter((t) => tageBis(t.start.slice(0, 10), jetzt) <= 1);
  const spaeter = termine.filter((t) => tageBis(t.start.slice(0, 10), jetzt) > 1);
  const fristen = (d?.fristen ?? []).filter((x) => tageBis(x.datum, jetzt) <= 14);

  return (
    <View>
      {anzeige.warnungen.map((w) => (
        <View key={w} style={[st.hinweis, { backgroundColor: f.warnHg, borderColor: f.warnRand }]}>
          <Text style={{ color: f.text }}>{w}</Text>
        </View>
      ))}

      {!!d?.wichtig.length && (
        <Abschnitt titel="Wichtig" symbol="🔴">
          {d.wichtig.map((w, i) => (
            <Zeile key={i} haupt={w.text} link={w.link} claudeLink={w.claudeLink} letzte={i === d.wichtig.length - 1} />
          ))}
        </Abschnitt>
      )}

      <Abschnitt titel="Termine heute & morgen" symbol="📅" anzahl={heuteMorgen.length}>
        {heuteMorgen.length ? heuteMorgen.map((t, i) => (
          <Zeile
            key={t.start + t.titel}
            haupt={`${terminZeit(t.start)}  ${t.titel}`}
            neben={[t.ort, t.hinweis, t.offen ? 'Einladung noch nicht beantwortet' : ''].filter(Boolean).join(' · ')}
            link={t.link}
            letzte={i === heuteMorgen.length - 1}
          />
        )) : <Leer text="Keine Termine heute und morgen." />}
      </Abschnitt>

      {!!fristen.length && (
        <Abschnitt titel="Fristen (14 Tage)" symbol="⏰" anzahl={fristen.length}>
          {fristen.map((x, i) => (
            <Zeile
              key={x.datum + x.was}
              marke={<PrioMarke p={x.prioritaet} />}
              haupt={x.was}
              neben={`${datumKurz(x.datum)} · ${inTagen(tageBis(x.datum, jetzt))}${x.errechnet ? ' · errechnet' : ''}${x.vorgang ? ` · ${x.vorgang}` : ''}`}
              link={x.link}
              claudeLink={x.claudeLink}
              letzte={i === fristen.length - 1}
            />
          ))}
        </Abschnitt>
      )}

      {!!d?.mails.length && (
        <Abschnitt titel="Mails mit Handlungsbedarf" symbol="✉️" anzahl={d.mails.length}>
          {d.mails.map((m, i) => (
            <Zeile
              key={i}
              haupt={`${m.absender}: ${m.betreff}`}
              neben={`→ ${m.wasTun}${m.entwurf ? ' · Entwurf liegt bereit' : ''}`}
              link={m.link}
              claudeLink={m.claudeLink}
              letzte={i === d.mails.length - 1}
            />
          ))}
        </Abschnitt>
      )}

      {!!d?.anrufeSms.length && (
        <Abschnitt titel="Anrufe & SMS" symbol="📞">
          {d.anrufeSms.map((a, i) => (
            <Zeile key={i} haupt={`${{ anruf: '📞', sms: '💬', erledigt: '✓' }[a.art]}  ${a.text}`} letzte={i === d.anrufeSms.length - 1} />
          ))}
        </Abschnitt>
      )}

      {!!d?.aufgaben.length && (
        <Abschnitt titel="Offene Aufgaben" symbol="✅" anzahl={d.aufgaben.length}>
          {d.aufgaben.map((a, i) => (
            <Zeile key={i} marke={<PrioMarke p={a.prioritaet} />} haupt={a.was} neben={a.vorgang} claudeLink={a.claudeLink} letzte={i === d.aufgaben.length - 1} />
          ))}
        </Abschnitt>
      )}

      {!!d?.auffaellig.length && (
        <Abschnitt titel="Auffällig" symbol="⚠️" warnung>
          {d.auffaellig.map((a, i) => <Zeile key={i} haupt={a} letzte={i === d.auffaellig.length - 1} />)}
        </Abschnitt>
      )}

      {!!spaeter.length && (
        <Abschnitt titel="Nächste Tage" symbol="🗓" anzahl={spaeter.length}>
          {spaeter.map((t, i) => (
            <Zeile key={t.start + t.titel} haupt={`${terminZeit(t.start)}  ${t.titel}`} neben={t.ort} link={t.link} letzte={i === spaeter.length - 1} />
          ))}
        </Abschnitt>
      )}

      {!!d?.abgelegt.length && (
        <Abschnitt titel="Abgelegt" symbol="🗄" anzahl={d.abgelegt.length}>
          {d.abgelegt.map((a, i) => (
            <Zeile key={i} haupt={a.name} neben={`→ ${a.ordner}`} link={a.link} letzte={i === d.abgelegt.length - 1} />
          ))}
        </Abschnitt>
      )}

      {!!d?.erledigt.length && (
        <Abschnitt titel="Was Tagesbuddy erledigt hat" symbol="🗂">
          {d.erledigt.map((e, i) => <Zeile key={i} haupt={e} letzte={i === d.erledigt.length - 1} />)}
        </Abschnitt>
      )}

      {!d && !!anzeige.briefingText && (
        <Abschnitt titel="Letztes Briefing" symbol="☀️">
          <Text style={[st.briefing, { color: f.text }]}>{anzeige.briefingText.trim()}</Text>
        </Abschnitt>
      )}

      {!!d && (d.links.gedaechtnis || d.links.notizen || d.links.briefing) && (
        <View style={st.links}>
          {d.links.notizen && <Text style={[st.link, { color: f.akzent }]} onPress={() => oeffnen(d.links.notizen)}>✍️ Meine Notizen</Text>}
          {d.links.gedaechtnis && <Text style={[st.link, { color: f.akzent }]} onPress={() => oeffnen(d.links.gedaechtnis)}>🧠 Gedächtnis</Text>}
          {d.links.briefing && <Text style={[st.link, { color: f.akzent }]} onPress={() => oeffnen(d.links.briefing)}>☀️ Briefing</Text>}
        </View>
      )}

      <Text style={[st.fuss, { color: f.leise }]}>
        Ausgewertet von Tagesbuddy – Fristen bitte am Original prüfen. Keine Rechtsberatung.
      </Text>
    </View>
  );
}

const st = StyleSheet.create({
  hinweis: { borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 12 },
  briefing: { fontSize: 14, lineHeight: 20, paddingBottom: 10 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 18, marginTop: 4, marginBottom: 10, paddingHorizontal: 4 },
  link: { fontSize: 15, fontWeight: '600', paddingVertical: 6 },
  fuss: { fontSize: 12, textAlign: 'center', marginTop: 8, marginBottom: 24 },
});
