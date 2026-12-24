import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView, View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, Animated, PanResponder } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// shortcut: LAN dev server; set to your computer's IP (or a deployed URL) when testing on a phone.
const SERVER = 'ws://192.168.1.10:8080';
const PLATFORMS = ['netflix', 'hulu', 'max', 'disney', 'prime', 'apple'];
const WATCHED_KEY = 'watched';

function Swipeable({ movie, onSwipe }) {
  const pan = useRef(new Animated.ValueXY()).current;
  const resp = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: () => true,
    onPanResponderMove: Animated.event([null, { dx: pan.x }], { useNativeDriver: false }),
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dx) > 100) onSwipe(g.dx > 0);
      else Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
    },
  })).current;
  return (
    <Animated.View {...resp.panHandlers} style={[s.card, { transform: [{ translateX: pan.x }, { rotate: pan.x.interpolate({ inputRange: [-200, 200], outputRange: ['-12deg', '12deg'] }) }] }]}>
      <Text style={s.title}>{movie.title}</Text>
      <Text style={s.sub}>{movie.year} · {movie.genres.join(', ')}</Text>
    </Animated.View>
  );
}

export default function App() {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [platform, setPlatform] = useState('netflix');
  const [mediaType, setMediaType] = useState('movie');
  const [state, setState] = useState(null);
  const [idx, setIdx] = useState(0);
  const [watched, setWatched] = useState([]);
  const ws = useRef(null);

  useEffect(() => { AsyncStorage.getItem(WATCHED_KEY).then((v) => v && setWatched(JSON.parse(v))); }, []);

  const send = (o) => ws.current?.send(JSON.stringify(o));
  const join = () => {
    ws.current = new WebSocket(SERVER);
    ws.current.onopen = () => send({ type: 'join', name, code, watched });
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

  let body;
  if (!state) {
    body = (
      <View style={s.pad}>
        <Text style={s.h1}>ReelMatch</Text>
        <TextInput style={s.input} placeholder="Your name" value={name} onChangeText={setName} />
        <TextInput style={s.input} placeholder="Lobby code (blank = new)" autoCapitalize="characters" value={code} onChangeText={setCode} />
        <Btn label="Join lobby" onPress={join} />
      </View>
    );
  } else if (!state.started) {
    body = (
      <View style={s.pad}>
        <Text style={s.h1}>Lobby {state.code}</Text>
        <Text>{state.members.map((m) => m.name).join(', ')}</Text>
        <Text style={s.h2}>Platform</Text>
        <View style={s.row}>{PLATFORMS.map((p) => <Chip key={p} label={p} on={p === platform} onPress={() => setPlatform(p)} />)}</View>
        <Text style={s.h2}>Watching</Text>
        <View style={s.row}>{['movie', 'tv'].map((t) => <Chip key={t} label={t} on={t === mediaType} onPress={() => setMediaType(t)} />)}</View>
        <Btn label="Start swiping" onPress={() => send({ type: 'start', platform, mediaType })} />
      </View>
    );
  } else if (state.allDone) {
    body = (
      <View style={s.pad}>
        <Text style={s.h1}>{state.matches.length ? 'It’s a match!' : 'No unanimous pick'}</Text>
        {state.matches.map((m) => (
          <View key={m.id} style={s.row}><Text style={s.h2}>{m.title}</Text><Btn label="We watched it" onPress={() => markWatched(m.id)} /></View>
        ))}
        <Text style={s.h2}>Others everyone might like</Text>
        <FlatList data={state.recommendations} keyExtractor={(m) => String(m.id)} renderItem={({ item }) => <Text>• {item.title}</Text>} />
      </View>
    );
  } else if (idx >= state.deck.length) {
    body = <View style={s.pad}><Text style={s.h2}>Waiting for the others… ({state.members.filter((m) => m.done).length}/{state.members.length})</Text></View>;
  } else {
    body = (
      <View style={s.pad}>
        <Swipeable key={state.deck[idx].id} movie={state.deck[idx]} onSwipe={swipe} />
        <View style={s.row}><Btn label="✕ Nope" onPress={() => swipe(false)} /><Btn label="♥ Like" onPress={() => swipe(true)} /></View>
      </View>
    );
  }
  return <SafeAreaView style={{ flex: 1 }}>{body}</SafeAreaView>;
}

const Btn = ({ label, onPress }) => <TouchableOpacity style={s.btn} onPress={onPress}><Text style={s.btnText}>{label}</Text></TouchableOpacity>;
const Chip = ({ label, on, onPress }) => <TouchableOpacity onPress={onPress} style={[s.chip, on && s.chipOn]}><Text style={on && { color: '#fff' }}>{label}</Text></TouchableOpacity>;

const s = StyleSheet.create({
  pad: { flex: 1, padding: 24, gap: 12, justifyContent: 'center' },
  h1: { fontSize: 32, fontWeight: '800' }, h2: { fontSize: 18, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'center' },
  btn: { backgroundColor: '#e63946', padding: 14, borderRadius: 10, alignItems: 'center' }, btnText: { color: '#fff', fontWeight: '700' },
  chip: { borderWidth: 1, borderColor: '#999', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 }, chipOn: { backgroundColor: '#e63946', borderColor: '#e63946' },
  card: { height: 360, borderRadius: 16, backgroundColor: '#1d3557', justifyContent: 'center', alignItems: 'center', padding: 20 },
  title: { color: '#fff', fontSize: 28, fontWeight: '800', textAlign: 'center' }, sub: { color: '#a8dadc', marginTop: 8 },
});
