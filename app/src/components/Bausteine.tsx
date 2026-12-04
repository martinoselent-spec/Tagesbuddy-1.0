import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ReactNode } from 'react';
import type { Prioritaet } from '../types';
import { useFarben } from '../theme';

export async function oeffnen(url?: string) {
  if (!url) return;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Link lässt sich nicht öffnen', url);
  }
}

export function Abschnitt({ titel, symbol, anzahl, children, warnung }: {
  titel: string; symbol: string; anzahl?: number; children: ReactNode; warnung?: boolean;
}) {
  const f = useFarben();
  return (
    <View
      style={[s.karte, { backgroundColor: warnung ? f.warnHg : f.karte, borderColor: warnung ? f.warnRand : f.linie }]}
      accessibilityRole="summary"
    >
      <View style={s.kopf}>
        <Text style={[s.titel, { color: f.text }]}>{symbol}  {titel}</Text>
        {anzahl !== undefined && <Text style={[s.anzahl, { color: f.leise }]}>{anzahl}</Text>}
      </View>
      {children}
    </View>
  );
}

export function Zeile({ haupt, neben, link, claudeLink, marke, letzte }: {
  haupt: string; neben?: string; link?: string; claudeLink?: string; marke?: ReactNode; letzte?: boolean;
}) {
  const f = useFarben();
  const inhalt = (
    <View style={s.zeileInnen}>
      {marke}
      <View style={{ flex: 1 }}>
        <Text style={[s.haupt, { color: f.text }]}>{haupt}</Text>
        {!!neben && <Text style={[s.neben, { color: f.leise }]}>{neben}</Text>}
      </View>
      {!!link && <Text style={[s.pfeil, { color: f.leise }]} accessibilityLabel="öffnen">›</Text>}
    </View>
  );
  return (
    <View style={[s.zeile, !letzte && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: f.linie }]}>
      {link ? (
        <Pressable onPress={() => oeffnen(link)} android_ripple={{ color: f.linie }} accessibilityRole="link">
          {inhalt}
        </Pressable>
      ) : inhalt}
      {!!claudeLink && <ClaudeButton url={claudeLink} />}
    </View>
  );
}

export function ClaudeButton({ url }: { url: string }) {
  const f = useFarben();
  return (
    <Pressable
      onPress={() => oeffnen(url)}
      style={({ pressed }) => [s.claude, { backgroundColor: f.akzent, opacity: pressed ? 0.8 : 1 }]}
      accessibilityRole="button"
      accessibilityLabel="In Claude bearbeiten"
    >
      <Text style={[s.claudeText, { color: f.akzentText }]}>💬 In Claude bearbeiten</Text>
    </Pressable>
  );
}

export function PrioMarke({ p }: { p: Prioritaet }) {
  const f = useFarben();
  const farbe = { DRINGEND: [f.dringend, f.dringendHg], BALD: [f.bald, f.baldHg], SPAETER: [f.spaeter, f.spaeterHg] }[p];
  const label = { DRINGEND: 'dringend', BALD: 'bald', SPAETER: 'später' }[p];
  return (
    <View style={[s.marke, { backgroundColor: farbe[1] }]}>
      <Text style={[s.markeText, { color: farbe[0] }]}>{label}</Text>
    </View>
  );
}

export function Leer({ text }: { text: string }) {
  const f = useFarben();
  return <Text style={[s.leer, { color: f.leise }]}>{text}</Text>;
}

const s = StyleSheet.create({
  karte: { borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4, marginBottom: 12 },
  kopf: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  titel: { fontSize: 16, fontWeight: '700', flex: 1 },
  anzahl: { fontSize: 13, fontVariant: ['tabular-nums'] },
  zeile: { paddingVertical: 10 },
  zeileInnen: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  haupt: { fontSize: 15, lineHeight: 21 },
  neben: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  pfeil: { fontSize: 22, lineHeight: 22, paddingLeft: 4 },
  claude: { alignSelf: 'flex-start', marginTop: 8, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  claudeText: { fontSize: 14, fontWeight: '700' },
  marke: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, marginTop: 1 },
  markeText: { fontSize: 12, fontWeight: '700' },
  leer: { fontSize: 14, paddingVertical: 10 },
});
