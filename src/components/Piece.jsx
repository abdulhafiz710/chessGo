import { memo, useState } from "react";
import PieceFallback from "./PieceFallback";

// Merida SVG set from lichess-org/lila (Armando Hernandez Marroquin).
// The original SVGs are served directly from the upstream repository; if the
// connection is unavailable, the built-in chess.go vector pieces remain usable.
function Piece({ type, color, className = "" }) {
  const [failed, setFailed] = useState(false);
  const code = `${color}${String(type).toUpperCase()}`;
  if (failed) return <PieceFallback type={type} color={color} className={className} />;
  return (
    <img
      src={`https://raw.githubusercontent.com/lichess-org/lila/master/public/piece/merida/${code}.svg`}
      className={`pc ${className}`}
      alt=""
      aria-hidden="true"
      draggable="false"
      onError={() => setFailed(true)}
    />
  );
}

export default memo(Piece);
