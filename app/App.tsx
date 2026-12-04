import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, AppState, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Uebersicht } from './src/components/Uebersicht';
import { demoDaten } from './src/demo';
import { istVeraltet, standText, tagUeberschrift } from './src/format';
import { abmelden, anmelden, googleVerfuegbar, stillAnmelden, WEB_CLIENT_ID, type Konto } from './src/google';
import { ausCache, cacheLoeschen, frischLaden } from './src/laden';
import { useFarben } from './src/theme';
import type { Anzeige } from './src/types';

type Phase = 'start' | 'anmelden' | 'bereit';
const AUTO_AKTUALISIEREN_NACH_MS = 2 * 60_000; // beim Zurückkehren in die App

export default function App() {
  return (
    <SafeAreaProvider>
      <Haupt />
    </SafeAreaProvider>
  );
}

function Haupt() {
  const f = useFarben();
  const [phase, setPhase] = useState<Phase>('start');
  const [konto, setKonto] = useState<Konto | null>(null);
  const [demo, setDemo] = useState(false);
  const [anzeige, setAnzeige] = useState<Anzeige | null>(null);
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [jetzt, setJetzt] = useState(() => new Date());
  const zuletzt = useRef(0);
  const laeuft = useRef(false);

  const aktualisieren = useCallback(async (istDemo = demo) => {
    if (laeuft.current) return;
    laeuft.current = true;
    setLaedt(true);
    setFehler(null);
    const now = new Date();
    setJetzt(now);
    try {
      if (istDemo) {
        await new Promise((r) => setTimeout(r, 400));
        setAnzeige({ daten: demoDaten(now), geladen: now.toISOString(), quelle: 'demo', warnungen: [] });
      } else {
        setAnzeige(await frischLaden(now));
      }
      zuletzt.current = Date.now();
    } catch (e) {
      setFehler(e instanceof Error ? e.message : String(e));
    } finally {
      laeuft.current = false;
      setLaedt(false);
    }
  }, [demo]);

  // App-Start: zuerst gespeicherten Stand zeigen, dann still anmelden und frisch laden.
  useEffect(() => {
    (async () => {
      const cache = await ausCache();
      if (cache) setAnzeige(cache);
      const k = await stillAnmelden();
      if (k) {
        setKonto(k);
        setPhase('bereit');
        aktualisieren(false);
      } else {
        setPhase('anmelden');
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Beim Zurückholen der App in den Vordergrund automatisch aktualisieren.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (z) => {
      if (z === 'active' && phase === 'bereit' && Date.now() - zuletzt.current > AUTO_AKTUALISIEREN_NACH_MS) {
        aktualisieren();
      }
    });
    return () => sub.remove();
  }, [phase, aktualisieren]);

  const onAnmelden = async () => {
    try {
      const k = await anmelden();
      if (!k) return;
      setKonto(k);
      setDemo(false);
      setPhase('bereit');
      aktualisieren(false);
    } catch (e) {
      Alert.alert('Anmeldung', e instanceof Error ? e.message : String(e));
    }
  };

  const onDemo = () => {
    setDemo(true);
    setPhase('bereit');
    aktualisieren(true);
  };

  const onAbmelden = () => {
    Alert.alert('Abmelden?', 'Der gespeicherte Stand auf dem Handy wird gelöscht.', [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Abmelden', style: 'destructive', onPress: async () => {
          await abmelden();
          await cacheLoeschen();
          setKonto(null); setAnzeige(null); setDemo(false); setPhase('anmelden');
        },
      },
    ]);
  };

  if (phase === 'start') {
    return (
      <SafeAreaView style={[st.mitte, { backgroundColor: f.hintergrund }]}>
        <StatusBar style="auto" />
        <ActivityIndicator color={f.akzent} size="large" />
      </SafeAreaView>
    );
  }

  if (phase === 'anmelden') {
    return (
      <SafeAreaView style={[st.mitte, { backgroundColor: f.hintergrund }]}>
        <StatusBar style="auto" />
        <Text style={[st.logo, { color: f.text }]}>☀️ Tagesbuddy</Text>
        <Text style={[st.unter, { color: f.leise }]}>
          Dein Morgen-Briefing, Fristen und Termine – direkt aus deinem Google Drive und Kalender.
        </Text>
        {googleVerfuegbar ? (
          <Pressable style={[st.knopf, { backgroundColor: f.akzent }]} onPress={onAnmelden} accessibilityRole="button">
            <Text style={[st.knopfText, { color: f.akzentText }]}>Mit Google anmelden</Text>
          </Pressable>
        ) : (
          <Text style={[st.unter, { color: f.leise }]}>Die Google-Anmeldung gibt es nur in der Android-App.</Text>
        )}
        {googleVerfuegbar && !WEB_CLIENT_ID && (
          <Text style={[st.klein, { color: f.dringend }]}>Hinweis: EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID fehlt im Build.</Text>
        )}
        <Pressable onPress={onDemo} accessibilityRole="button" style={st.demoKnopf}>
          <Text style={{ color: f.akzent, fontWeight: '600' }}>Demo mit Beispieldaten ansehen</Text>
        </Pressable>
        <Text style={[st.klein, { color: f.leise }]}>Nur Lesezugriff. Die App ändert nichts in deinem Konto.</Text>
      </SafeAreaView>
    );
  }

  const veraltet = anzeige?.daten && anzeige.quelle !== 'demo' && istVeraltet(anzeige.daten.erstellt, jetzt);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: f.hintergrund }} edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <View style={[st.leiste, { borderBottomColor: f.linie }]}>
        <View style={{ flex: 1 }}>
          <Text style={[st.tag, { color: f.text }]}>{tagUeberschrift(jetzt)}</Text>
          <Text style={[st.stand, { color: veraltet ? f.dringend : f.leise }]} numberOfLines={1}>
            {demo ? 'Demo-Modus · Beispieldaten'
              : anzeige?.daten ? `Briefing ${standText(anzeige.daten.erstellt, jetzt)} · geladen ${standText(anzeige.geladen, jetzt)}${anzeige.quelle === 'cache' ? ' (gespeichert)' : ''}`
                : anzeige ? `geladen ${standText(anzeige.geladen, jetzt)}` : 'noch nicht geladen'}
          </Text>
        </View>
        <Pressable
          onPress={() => aktualisieren()}
          disabled={laedt}
          style={({ pressed }) => [st.aktualisieren, { backgroundColor: f.akzent, opacity: pressed || laedt ? 0.7 : 1 }]}
          accessibilityRole="button"
          accessibilityLabel="Aktualisieren"
        >
          {laedt ? <ActivityIndicator color={f.akzentText} size="small" /> : <Text style={[st.aktualisierenText, { color: f.akzentText }]}>⟳  Aktualisieren</Text>}
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={st.inhalt}
        refreshControl={<RefreshControl refreshing={laedt} onRefresh={() => aktualisieren()} colors={[f.akzent]} tintColor={f.akzent} />}
      >
        {!!fehler && (
          <View style={[st.fehler, { backgroundColor: f.dringendHg }]}>
            <Text style={{ color: f.dringend, fontWeight: '700' }}>Aktualisieren fehlgeschlagen</Text>
            <Text style={{ color: f.text, marginTop: 4 }}>{fehler}</Text>
            {anzeige && <Text style={{ color: f.leise, marginTop: 4 }}>Angezeigt wird der zuletzt gespeicherte Stand.</Text>}
          </View>
        )}
        {veraltet && (
          <View style={[st.fehler, { backgroundColor: f.warnHg }]}>
            <Text style={{ color: f.text }}>
              Das Briefing ist nicht von heute. Der Morgenlauf startet um 6:35 Uhr – bitte später noch einmal aktualisieren.
            </Text>
          </View>
        )}
        {anzeige ? <Uebersicht anzeige={anzeige} jetzt={jetzt} /> : !fehler && <ActivityIndicator color={f.akzent} style={{ marginTop: 40 }} />}

        <Pressable onPress={demo ? () => { setDemo(false); setAnzeige(null); setPhase('anmelden'); } : onAbmelden} style={st.konto}>
          <Text style={{ color: f.leise, fontSize: 13 }}>
            {demo ? 'Demo beenden' : `Angemeldet als ${konto?.email ?? '–'} · Abmelden`}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  mitte: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 },
  logo: { fontSize: 32, fontWeight: '800' },
  unter: { fontSize: 16, textAlign: 'center', lineHeight: 22 },
  klein: { fontSize: 13, textAlign: 'center' },
  knopf: { paddingHorizontal: 24, paddingVertical: 14, borderRadius: 12, marginTop: 8 },
  knopfText: { fontSize: 17, fontWeight: '700' },
  demoKnopf: { padding: 10 },
  leiste: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12 },
  tag: { fontSize: 20, fontWeight: '800' },
  stand: { fontSize: 12, marginTop: 2 },
  aktualisieren: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, minWidth: 132, alignItems: 'center' },
  aktualisierenText: { fontSize: 15, fontWeight: '700' },
  inhalt: { padding: 16 },
  fehler: { borderRadius: 10, padding: 12, marginBottom: 12 },
  konto: { alignItems: 'center', paddingVertical: 12, marginBottom: 20 },
});
