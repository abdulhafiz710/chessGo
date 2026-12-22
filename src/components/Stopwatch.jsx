import { useEffect, useState } from "react";

// Yechish vaqtini ko'rsatadi (faqat ko'rsatish uchun; rasmiy vaqtni server o'lchaydi). 5 soniyagacha yashil — "Speed +10" imkoni bor.
export default function Stopwatch({ since, running, fast = 5, finalSecs = null }) {
  const [ms, setMs] = useState(() => Date.now() - since);
  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => setMs(Date.now() - since), 100);
    return () => clearInterval(id);
  }, [since, running]);
  const secs = running || finalSecs === null ? ms / 1000 : finalSecs;
  return <div className={`pz-stop${secs <= fast ? " fast" : ""}`}>⏱ {secs.toFixed(1)} s</div>;
}
