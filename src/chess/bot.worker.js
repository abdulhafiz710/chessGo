import { findBestMove } from "./engine";

// Qidiruv alohida oqimda ishlaydi — interfeys qotib qolmaydi.
self.onmessage = (e) => {
  const { id, fen, params } = e.data;
  let move = null;
  try { move = findBestMove(fen, params); } catch (err) { console.error("bot xatosi", err); }
  self.postMessage({ id, move });
};
