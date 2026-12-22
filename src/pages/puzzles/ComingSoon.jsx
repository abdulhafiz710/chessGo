import { Link } from "react-router-dom";
import PuzzleNav from "./PuzzleNav";

const INFO = {
  battle: { icon: "⚔️", title: "Puzzle Battle", text: "Boshqa o'yinchi bilan bir xil jumboqlarni tezlikda yechish bellashuvi. Buning uchun real vaqtli (online) rejim kerak — keyingi versiyada qo'shiladi." },
  custom: { icon: "📝", title: "Custom Puzzles", text: "Mavzu va qiyinlikni o'zingiz tanlab mashq qilish sahifasi keyingi versiyada qo'shiladi." }
};

export default function ComingSoon({ page }) {
  const x = INFO[page];
  return (
    <div className="pz-page">
      <PuzzleNav />
      <div className="pz-soon">
        <span>{x.icon}</span>
        <h1>{x.title}</h1>
        <p>{x.text}</p>
        <b className="pz-badge">Tez orada</b>
        <div className="pz-actions"><Link to="/puzzles" className="pz-btn green">Puzzles</Link><Link to="/puzzles/rush" className="pz-btn">Puzzle Rush</Link></div>
      </div>
    </div>
  );
}
