# ReelMatch 🎬
Tinder-for-movie-night. Join a lobby, pick your streaming platform and movie/TV, swipe, and watch whatever everyone liked.

- `server/` – Node WebSocket lobby server + matching logic (`npm test`, `npm start`)
- `app/` – Expo React Native app for iOS and Android (`npm install && npx expo start`; set `SERVER` in `App.js` to your machine's IP)

Prototype limits: mock 20-title catalog (swap for TMDB), in-memory lobbies, watched list stored on-device only, no auth.
