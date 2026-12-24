import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView, View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, Animated, PanResponder, Switch, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// shortcut: LAN dev server; set to your computer's IP (or a deployed URL) when testing on a phone.
const SERVER = 'ws://192.168.1.10:8080';
const PLATFORMS = { netflix: 'Netflix', hulu: 'Hulu', max: 'Max', disney: 'Disney+', prime: 'Prime Video', apple: 'Apple TV+' };
const WATCHED_KEY = 'watched';
const THEME_KEY = 'theme';
const LIGHT = { bg: '#f6f5f2', surface: '#ffffff', text: '#16181d', muted: '#6a6f7a', line: '#e3e1dc', accent: '#e5484d', onAccent: '#ffffff' };
const DARK = { bg: '#0f1115', surface: '#1a1d24', text: '#f1f2f4', muted: '#9aa0ab', line: '#2a2e37', accent: '#ff5c61', onAccent: '#1a0507' };
const HUE = { scifi: 215, action: 8, thriller: 265, drama: 340, animation: 160, comedy: 42, mystery: 285, horror: 350, family: 130, romance: 320, crime: 25 };
const genreLabel = (g) => (g === 'scifi' ? 'sci-fi' : g);

const ThemeCtx = React.createContext(LIGHT);
const useT = () => React.useContext(ThemeCtx);

function Swipeable({ movie, platform, onSwipe }) {
  const t = useT();
  const pan = useRef(new Animated.ValueXY()).current;
  const resp = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: () => true,
    onPanResponderMove: Animated.event([null, { dx: pan.x }], { useNativeDriver: false }),
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dx) > 100) onSwipe(g.dx > 0);
      else Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
    },
  })).current;
  const hue = HUE[movie.genres[0]] ?? 220;
  return (
    <Animated.View
      {...resp.panHandlers}
      style={[s.card, { backgroundColor: `hsl(${hue}, 55%, 28%)` }, { transform: [{ translateX: pan.x }, { rotate: pan.x.interpolate({ inputRange: [-200, 200], outputRange: ['-10deg', '10deg'] }) }] }]}
    >
      <Text style={s.pill}>{PLATFORMS[platform]}</Text>
      <Text style={s.title}>{movie.title}</Text>
      <Text style={s.sub}>{movie.year} · {movie.genres.map(genreLabel).join(', ')}</Text>
    </Animated.View>
  );
}

export default function App() {
  const system = useColorScheme();
  const [dark, setDark] = useState(system === 'dark');
  const t = dark ? DARK : LIGHT;
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [platform, setPlatform] = useState('netflix');
  const [mediaType, setMediaType] = useState('movie');
  const [state, setState] = useState(null);
  const [idx, setIdx] = useState(0);
  const [watched, setWatched] = useState([]);
  const ws = useRef(null);

  useEffect(() => {
    AsyncStorage.getItem(WATCHED_KEY).then((v) => v && setWatched(JSON.parse(v)));
    AsyncStorage.getItem(THEME_KEY).then((v) => v && setDark(v === 'dark'));
  }, []);

  const toggleTheme = (on) => { setDark(on); AsyncStorage.setItem(THEME_KEY, on ? 'dark' : 'light'); };
  const send = (o) => ws.current?.send(JSON.stringify(o));
  const join = () => {
    ws.current = new WebSocket(SERVER);
    ws.current.onopen = () => send({ type: 'join', name: name.trim() || 'Guest', code: code.trim(), watched });
    ws.current.onmessage = (e) => {
      const next = JSON.parse(e.data);
      setState((prev) => { if (!prev?.started || !next.started) setIdx(0); return next; });
    };
  };
  const markWatched = (id) => {
    const next = [...new Set([...watched, id])];
    setWatched(next);
    AsyncStorage.setItem(WATCHED_KEY, JSON.stringify(next));
  };
  const swipe = (like) => {
    const m = state.deck[idx];
    send({ type: 'swipe', movieId: m.id, like, last: idx === state.deck.length - 1 });
    setIdx(idx + 1);
  };

  const st = styles(t);
  let body;
  if (!state) {
    body = (
      <View style={st.pad}>
        <Text style={st.h1}>Pick a movie night together</Text>
        <Text style={st.muted}>Join a lobby, swipe on titles, and see what everyone liked.</Text>
        <TextInput style={st.input} placeholder="Your name" placeholderTextColor={t.muted} value={name} onChangeText={setName} />
        <TextInput style={st.input} placeholder="Lobby code (leave blank to start one)" placeholderTextColor={t.muted} autoCapitalize="characters" value={code} onChangeText={setCode} />
        <Btn t={t} label="Join lobby" onPress={join} />
      </View>
    );
  } else if (!state.started) {
    body = (
      <View style={st.pad}>
        <Text style={st.h1}>Lobby</Text>
        <Text style={st.muted}>Share this code with your group.</Text>
        <Text style={st.code}>{state.code}</Text>
        <Text style={st.muted}>{state.members.map((m) => m.name).join(', ')}</Text>
        <Text style={st.h2}>Platform</Text>
        <View style={st.chips}>{Object.entries(PLATFORMS).map(([k, v]) => <Chip key={k} t={t} label={v} on={k === platform} onPress={() => setPlatform(k)} />)}</View>
        <Text style={st.h2}>Watching</Text>
        <View style={st.chips}>{[['movie', 'Movies'], ['tv', 'TV shows']].map(([k, v]) => <Chip key={k} t={t} label={v} on={k === mediaType} onPress={() => setMediaType(k)} />)}</View>
        <Btn t={t} label="Start swiping" onPress={() => send({ type: 'start', platform, mediaType })} />
      </View>
    );
  } else if (state.allDone) {
    body = (
      <View style={st.pad}>
        <Text style={st.h1}>{state.matches.length ? 'You all liked' : 'No match this time'}</Text>
        {state.matches.length === 0 && <Text style={st.muted}>Nobody agreed on a title. Try another platform.</Text>}
        {state.matches.map((m) => (
          <View key={m.id} style={st.rowCard}>
            <Text style={st.rowTitle}>{m.title}</Text>
            <TouchableOpacity onPress={() => markWatched(m.id)}><Text style={st.link}>{watched.includes(m.id) ? 'Saved' : 'Mark as watched'}</Text></TouchableOpacity>
          </View>
        ))}
        {state.recommendations.length > 0 && <Text style={st.h2}>Also worth a look</Text>}
        <FlatList data={state.recommendations} keyExtractor={(m) => String(m.id)} renderItem={({ item }) => <View style={st.rowCard}><Text style={st.rowTitle}>{item.title}</Text><Text style={st.muted}>{item.year}</Text></View>} />
      </View>
    );
  } else if (idx >= state.deck.length) {
    body = (
      <View style={[st.pad, { alignItems: 'center' }]}>
        <Text style={st.h1}>Done</Text>
        <Text style={st.muted}>Waiting for the others ({state.members.filter((m) => m.done).length} of {state.members.length} finished)</Text>
      </View>
    );
  } else {
    body = (
      <View style={st.pad}>
        <View style={st.track}><View style={[st.bar, { width: `${(idx / state.deck.length) * 100}%` }]} /></View>
        <Swipeable key={state.deck[idx].id} movie={state.deck[idx]} platform={state.platform} onSwipe={swipe} />
        <View style={st.actions}>
          <Btn t={t} ghost label="Pass" onPress={() => swipe(false)} />
          <Btn t={t} label="Like" onPress={() => swipe(true)} />
        </View>
      </View>
    );
  }

  return (
    <ThemeCtx.Provider value={t}>
      <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
        <View style={st.header}>
          <Text style={st.brand}>Reel<Text style={{ color: t.accent }}>Match</Text></Text>
          <View style={st.themeRow}>
            <Text style={st.muted}>Dark mode</Text>
            <Switch value={dark} onValueChange={toggleTheme} trackColor={{ true: t.accent, false: t.line }} accessibilityLabel="Dark mode" />
          </View>
        </View>
        {body}
      </SafeAreaView>
    </ThemeCtx.Provider>
  );
}

const Btn = ({ t, label, onPress, ghost }) => (
  <TouchableOpacity onPress={onPress} style={[s.btn, ghost ? { backgroundColor: t.surface, borderWidth: 1, borderColor: t.line } : { backgroundColor: t.accent }]}>
    <Text style={{ fontWeight: '700', color: ghost ? t.text : t.onAccent }}>{label}</Text>
  </TouchableOpacity>
);
const Chip = ({ t, label, on, onPress }) => (
  <TouchableOpacity onPress={onPress} style={[s.chip, { borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accent : t.surface }]}>
    <Text style={{ color: on ? t.onAccent : t.text, fontWeight: on ? '600' : '400' }}>{label}</Text>
  </TouchableOpacity>
);

const s = StyleSheet.create({
  btn: { flex: 1, padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  card: { height: 380, borderRadius: 24, justifyContent: 'flex-end', padding: 28 },
  pill: { position: 'absolute', top: 20, left: 20, color: '#fff', backgroundColor: 'rgba(0,0,0,.35)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, overflow: 'hidden', fontSize: 13 },
  title: { color: '#fff', fontSize: 34, fontWeight: '800', letterSpacing: -0.5 },
  sub: { color: 'rgba(255,255,255,.85)', marginTop: 8, textTransform: 'capitalize' },
});

const styles = (t) => StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16 },
  brand: { fontSize: 20, fontWeight: '800', color: t.text },
  themeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pad: { flex: 1, padding: 20, gap: 12 },
  h1: { fontSize: 30, fontWeight: '800', color: t.text, marginTop: 12, letterSpacing: -0.5 },
  h2: { fontSize: 13, fontWeight: '600', color: t.muted, textTransform: 'uppercase', letterSpacing: 1, marginTop: 12 },
  muted: { color: t.muted },
  input: { borderWidth: 1, borderColor: t.line, borderRadius: 12, padding: 14, backgroundColor: t.surface, color: t.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  code: { fontSize: 28, fontWeight: '700', letterSpacing: 6, color: t.text, alignSelf: 'flex-start', backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, borderStyle: 'dashed', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8, overflow: 'hidden' },
  rowCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, borderRadius: 12, padding: 14, marginBottom: 8 },
  rowTitle: { color: t.text, fontWeight: '600', fontSize: 16 },
  link: { color: t.accent, fontWeight: '600' },
  track: { height: 4, backgroundColor: t.line, borderRadius: 2, overflow: 'hidden' },
  bar: { height: 4, backgroundColor: t.accent },
  actions: { flexDirection: 'row', gap: 12 },
});
