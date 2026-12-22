// Bot darajalari. Reytinglar taxminiy; server o'z reyting jadvalini alohida saqlaydi.
export const BOTS = [
  { id: 1, name: "Sardor", rating: 400, emoji: "🐣", desc: "Endi o'rganmoqda. Ko'p xato qiladi.", params: { depth: 1, noise: 260, randomP: 0.25, timeMs: 400 } },
  { id: 2, name: "Dilnoza", rating: 800, emoji: "🌱", desc: "Asosiy qoidalarni biladi, taktikada adashadi.", params: { depth: 1, noise: 110, randomP: 0.06, timeMs: 500 } },
  { id: 3, name: "Jasur", rating: 1200, emoji: "♞", desc: "Bir-ikki yurishni ko'radi. Qulagan donani oladi.", params: { depth: 2, noise: 45, randomP: 0.02, timeMs: 800 } },
  { id: 4, name: "Madina", rating: 1600, emoji: "♝", desc: "Taktikada kuchli, kamdan-kam xato qiladi.", params: { depth: 3, noise: 12, randomP: 0, timeMs: 1500 } },
  { id: 5, name: "Temur", rating: 2000, emoji: "♛", desc: "Chuqur hisoblaydi. Jiddiy sinov.", params: { depth: 4, noise: 0, randomP: 0, timeMs: 2500 } }
];
export const botById = (id) => BOTS.find((b) => b.id === Number(id)) || BOTS[2];
