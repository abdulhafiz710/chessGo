// FIDE klassik reyting ro'yxati, 2026-yil noyabr (Top 10, Open). Manba: FIDE / chess.com yangiliklari.
// Murabbiylar — shu o'yinchilar nomi bilan atalgan bot uslublari; ular chess.go bilan bog'liq emas.
export const COACHES = [
  { id: "carlsen", name: "Magnus Carlsen", short: "Magnus", country: "NOR", rank: 1, rating: 2823, hue: 215 },
  { id: "nakamura", name: "Hikaru Nakamura", short: "Hikaru", country: "USA", rank: 2, rating: 2792, hue: 8 },
  { id: "caruana", name: "Fabiano Caruana", short: "Fabiano", country: "USA", rank: 3, rating: 2783, hue: 265 },
  { id: "sindarov", name: "Javokhir Sindarov", short: "Javokhir", country: "UZB", rank: 4, rating: 2782, hue: 150 },
  { id: "abdusattorov", name: "Nodirbek Abdusattorov", short: "Nodirbek", country: "UZB", rank: 5, rating: 2772, hue: 185 },
  { id: "so", name: "Wesley So", short: "Wesley", country: "USA", rank: 6, rating: 2771, hue: 32 },
  { id: "praggnanandhaa", name: "Praggnanandhaa R", short: "Pragg", country: "IND", rank: 7, rating: 2763, hue: 335 },
  { id: "weiyi", name: "Wei Yi", short: "Wei Yi", country: "CHN", rank: 8, rating: 2761, hue: 0 },
  { id: "keymer", name: "Vincent Keymer", short: "Vincent", country: "GER", rank: 9, rating: 2761, hue: 48 },
  { id: "firouzja", name: "Alireza Firouzja", short: "Alireza", country: "FRA", rank: 10, rating: 2757, hue: 285 }
];
export const coachById = (id) => COACHES.find((c) => c.id === id) || COACHES[0];

export const EXPERIENCES = [
  { id: "none", text: "I don't know how to play", piece: "p", bot: 1 },
  { id: "basics", text: "I know the rules and basics", piece: "n", bot: 2 },
  { id: "tactics", text: "I know strategies and tactics", piece: "r", bot: 4 },
  { id: "tournament", text: "I'm a tournament player", piece: "q", bot: 5 }
];

export const GOALS = [
  { id: "hobby", text: "Enjoy a fun hobby", icon: "🌞" },
  { id: "friends", text: "Play with friends", icon: "🤝" },
  { id: "better", text: "Get better at chess", icon: "📈" },
  { id: "play", text: "Just here to play", icon: "🎯" },
  { id: "sharp", text: "Keep my mind sharp", icon: "🧠" },
  { id: "back", text: "Get back into the game", icon: "🔄" },
  { id: "into", text: "Get into chess", icon: "♞" }
];
