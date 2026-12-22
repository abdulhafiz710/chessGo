import { memo, useId } from "react";

// Original SVG dona to'plami. Siluetlar bepul DejaVu Sans shriftidan (Bitstream Vera litsenziyasi) olingan,
// ichki detallar, soya va gradientlar qo'lda chizilgan. Hech qanday tashqi rasm fayli kerak emas.
const D = {
  k: "M23.6 93V71Q21.1 70.2 19 69Q15 65.9 11.9 60.2Q8.8 54.6 8.8 48.4Q8.8 42.2 11.9 36.6Q15.1 30.9 20.8 27.9Q26.5 24.8 32.5 24.8Q37.1 24.8 41.4 26.6V26.5Q41.4 24.4 42.5 22.6Q43.5 20.8 45.3 19.8Q46.1 19.4 47 19.1V16H40.8V12H47V7H53V12H59.3V16H53V19.1Q54 19.4 54.7 19.8Q56.5 20.8 57.6 22.6Q58.6 24.4 58.6 26.5V26.6Q63 24.8 67.5 24.8Q73.5 24.8 79.2 27.9Q84.9 30.9 88.1 36.6Q91.2 42.2 91.2 48.4Q91.2 54.6 88.1 60.2Q85 65.9 81.1 69Q78.9 70.2 76.5 71V93Z",
  q: "M16.4 34.4Q10.9 34.3 10.2 28.8Q10.2 27.2 11.1 25.8Q11.9 24.3 13.4 23.5Q15 22.7 16.7 22.7Q18.3 22.7 19.8 23.5Q21.4 24.3 22.2 25.8Q23 27.2 23 28.8Q22.8 32.5 19.5 33.8L33.2 62.9L30.2 22.5Q25.5 22.5 24.4 17.2Q24.4 15.6 25.3 14.1Q26.1 12.7 27.6 11.9Q29.1 11.1 30.9 11.1Q32.5 11.1 34 11.9Q35.6 12.7 36.4 14.1Q37.2 15.6 37.2 17.2Q37.1 19.8 34.5 21.7L45.3 64.7L47.8 17.6Q44 15.9 43.8 13.1Q43.8 11.5 44.7 10Q45.6 8.5 47.1 7.7Q48.6 7 50.2 7Q51.8 7 53.4 7.7Q54.9 8.5 55.7 10Q56.6 11.5 56.6 13.1Q56.4 16.2 52.6 17.6L54.8 64.8L65.4 22.3Q62.8 19.6 62.8 17.2Q62.8 15.6 63.6 14.2Q64.4 12.7 66 11.9Q67.5 11.1 69.1 11.1Q70.8 11.1 72.4 11.9Q73.9 12.7 74.7 14.2Q75.6 15.6 75.6 17.2Q74.9 22.1 70 23L64.7 62.9L79.5 33.3Q77 31.3 77 28.8Q77 27.2 77.9 25.8Q78.7 24.3 80.2 23.5Q81.7 22.8 83.3 22.8Q85.1 22.8 86.6 23.5Q88.1 24.3 88.9 25.8Q89.8 27.2 89.8 28.8Q89 34.2 83.3 34.2L74.1 60.9V93H24.6V60.9Z",
  r: "M41.9 7.1H57.8V16H67.6V7.1H83.1V16.4H76.5V24.7L71.2 33.3V67L76.5 75.5V83.7H83.1V93.1H16.9V83.7H23.5V75.5L28.8 66.8H28.9V33.4H28.8L23.5 24.7V16.4H16.9V7.1H32.1V16H41.9Z",
  b: "M36.5 63.5Q36.5 60 38.4 57Q38.8 56 39.5 55.2Q36 53 34 49.4Q31.6 45.2 31.5 40.6V40.4Q31.6 35.8 34 31.6Q36.4 27.3 40.9 24.9Q42.5 24.1 44.3 23.5Q42.8 22.5 41.8 20.8Q40.5 18.6 40.5 16.2Q40.5 13.7 41.8 11.6Q43.1 9.4 45.3 8.2Q47.6 7 50 7Q52.4 7 54.6 8.2Q56.8 9.4 58.1 11.6Q59.4 13.7 59.4 16.2Q59.4 18.6 58.2 20.8Q57.3 22.5 55.8 23.6Q57.4 24.1 59.1 24.9Q63.5 27.3 66 31.6Q68.5 35.8 68.5 40.4V40.6Q68.5 45.2 66 49.4Q63.9 52.9 60.6 55.1Q61.2 56 61.7 57Q63.5 60 63.5 63.5Q63.5 66.8 61.6 69.9L77.6 93H22.4L38 69.8Q36.5 66.7 36.5 63.5Z",
  n: "M42.6 20.9Q44.8 19.6 44.8 17.3Q44.8 15.9 43.9 14.3Q43 12.6 43 11.4Q43 8.7 46.4 7Q51.3 11.7 51.7 14.2Q52.1 16.8 52.1 17.5Q52.1 20.2 50.2 20.9H50.4Q50.4 21 50.3 21Q81.1 40.5 83.7 93H27.9Q27.2 89.8 27.2 86.4Q27.2 77.2 38.8 69.1Q50.5 61 50.5 54.5Q50.5 54 50.4 53.6Q46.6 63.2 39.9 63.2Q39.9 63.2 39.3 63.2Q34.1 71.6 28.2 71.6Q28 71.6 27.8 71.6L30.6 65.6L24.4 70.2Q17.9 68.6 16.3 63.9Q21.4 50.7 21.4 39.8Q21.4 38.2 21.3 36.7Q24 30.5 29.7 24.5Q29.9 23.9 29.9 23.4Q29.9 21.8 28.6 21Q27.3 20.3 27.3 18.3Q27.3 16.1 28.4 12.3Q34.4 13.9 37.6 20.9Z",
  p: "M15.4 93.1Q14.7 89.8 14.7 86.4Q14.7 77.2 19.5 68.8Q24.2 60.4 32.6 55.9Q34.8 54.7 37.1 53.9Q35.4 52.2 34.2 50Q31.7 45.7 31.7 41Q31.7 36.2 34.2 31.9Q36.6 27.5 41.1 25.1Q42.6 24.3 44.3 23.7Q42.8 22.6 41.9 21Q40.6 18.7 40.6 16.3Q40.6 13.9 41.9 11.7Q43.1 9.5 45.4 8.3Q47.6 7.1 50 7.1Q52.3 7.1 54.5 8.3Q56.8 9.5 58 11.7Q59.3 13.9 59.3 16.3Q59.3 18.7 58.1 21Q57.2 22.6 55.7 23.8Q57.3 24.3 59 25.1Q63.3 27.5 65.8 31.9Q68.3 36.2 68.3 41Q68.3 45.7 65.9 50Q64.6 52.2 62.9 53.9Q65.1 54.8 67.3 55.9Q75.7 60.4 80.5 68.8Q85.3 77.2 85.3 86.4Q85.3 89.8 84.6 93.1Z"
};

// Siluet ichiga kesilib chiziladigan detallar (clipPath tufayli chiziqlar dona chegarasidan chiqmaydi).
const LINES = {
  k: "M0 72H100M0 84H100",
  q: "M0 66H100M0 78H100",
  r: "M0 33H100M0 76H100M0 85H100",
  b: "M0 52H100M0 63H100M0 82H100",
  n: "M0 84H100M0 76H100",
  p: "M0 70H100M0 84H100"
};
// Qo'shimcha detallar: ot ko'zi, fil kesigi, tojdagi chiziqlar.
const EXTRA = {
  b: "M50 22L58 33",
  n: "M58 20C67 28 70 42 67 56",
  q: "M0 0",
  k: "M0 0",
  r: "M0 0",
  p: "M0 0"
};

function PieceFallback({ type, color, className = "" }) {
  const w = color === "w";
  const stroke = w ? "#2a2a2a" : "#0c0c0c";
  const line = w ? "#2a2a2a" : "#f2f2f2";
  // Har bir nusxa o'z gradient/clipPath id sini oladi: bir xil id lar takrorlansa, birinchisi yashirin (display:none) elementda bo'lganda
  // boshqa donalar noto'g'ri chizilib qolishi mumkin.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gid = `pg${uid}`;
  const cid = `pc${uid}`;
  const sid = `sh${uid}`;
  return (
    <svg viewBox="0 0 100 100" className={`pc ${className}`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gid} x1="0.15" y1="0" x2="0.85" y2="1">
          {w ? <><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#d6dbe4" /></>
             : <><stop offset="0" stopColor="#5c5c5c" /><stop offset="1" stopColor="#1d1d1d" /></>}
        </linearGradient>
        <linearGradient id={sid} x1="0" y1="0" x2="1" y2="0">
          {w ? <><stop offset=".35" stopColor="#7d889c" stopOpacity="0" /><stop offset="1" stopColor="#6b7690" stopOpacity=".38" /></>
             : <><stop offset="0" stopColor="#ffffff" stopOpacity=".2" /><stop offset=".6" stopColor="#ffffff" stopOpacity="0" /></>}
        </linearGradient>
        <clipPath id={cid}><path d={D[type]} /></clipPath>
      </defs>
      <path d={D[type]} fill={`url(#${gid})`} />
      <g clipPath={`url(#${cid})`}>
        <rect x="0" y="0" width="100" height="100" fill={`url(#${sid})`} />
        <path d={LINES[type]} stroke={line} strokeWidth="1.5" opacity={w ? 0.55 : 0.4} fill="none" />
      </g>
      {type === "b" && <path d={EXTRA.b} stroke={line} strokeWidth="2.6" strokeLinecap="round" fill="none" opacity={w ? 0.85 : 0.7} />}
      {type === "n" && <>
        <path d={EXTRA.n} stroke={line} strokeWidth="1.6" strokeLinecap="round" fill="none" opacity={w ? 0.5 : 0.4} />
        <circle cx="40" cy="30" r="2.6" fill={w ? "#2a2a2a" : "#f2f2f2"} />
      </>}
      <path d={D[type]} fill="none" stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  );
}

export default memo(PieceFallback);
