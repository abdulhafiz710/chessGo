import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { learningModules, loadProgress, saveProgress } from "./Learn";

const lessonContent = {
  "piece-basics": {
    title: "Piece Basics",
    intro: "Chessdagi har bir dona qanday yurishini bilish — yaxshi o'yinning birinchi qadami.",
    sections: [
      ["King", "Shoh bir yurishda istalgan yo'nalishga faqat bitta katak yuradi. Shohni hujum ostida qoldirish mumkin emas."],
      ["Queen", "Vazir to'g'ri va diagonal yo'nalishda istalgan masofaga yuradi."],
      ["Rook", "Tura gorizontal va vertikal yo'nalishda yuradi. Ochiq ustunlarda u juda kuchli."],
      ["Bishop", "Fil diagonal bo'ylab yuradi va har doim o'z rangidagi kataklarda qoladi."],
      ["Knight", "Ot L shaklida yuradi va boshqa donalar ustidan sakray oladi."],
      ["Pawn", "Piyoda oldinga yuradi, lekin donalarni diagonal bo'ylab uradi. Birinchi yurishda ikki katak yurishi mumkin."]
    ]
  },
  "opening-basics": {
    title: "Opening Basics",
    intro: "Debyutning maqsadi barcha donalarni rivojlantirish, markazni nazorat qilish va shohni xavfsiz joyga olib chiqishdir.",
    sections: [
      ["1. Markaz", "e4, d4, e5 va d5 kabi markaziy kataklarga ta'sir o'tkazing."],
      ["2. Rivojlantirish", "Avval ot va fillarni o'yinga kiriting; bir donani qayta-qayta yuritishni kamaytiring."],
      ["3. Shoh xavfsizligi", "Qisqa rokada qilish ko'p hollarda shohni tezroq xavfsizlashtiradi."],
      ["4. Reja", "Debyutdan keyin qaysi qanotda o'ynashingiz va qaysi donani yaxshilashingizni belgilang."]
    ]
  },
  "knight-tactics": {
    title: "Knight Tactics",
    intro: "Otning noodatiy yurishi ko'plab ikki tomonlama hujumlar va forklar yaratishga yordam beradi.",
    sections: [
      ["Fork", "Bitta otning bir vaqtning o'zida ikki yoki undan ortiq muhim donaga hujum qilishini izlang."],
      ["Outpost", "Dushman piyodalari haydab chiqara olmaydigan kuchli markaziy katakda ot uchun tayanch yarating."],
      ["Checks", "Avval shoh e'lon qilish (check) yurishlarini tekshiring: otning sakkizta ehtimoliy yo'nalishi ko'plab taktikalar beradi."]
    ]
  },
  "tactical-patterns": {
    title: "Tactical Patterns",
    intro: "Taktikani topish uchun har yurishda shoh, urish va tahdidlarni tekshirish odatini yarating.",
    sections: [
      ["Pin", "Muhim dona shoh yoki undan qimmatroq dona ortida turganida pin yuzaga kelishi mumkin."],
      ["Skewer", "Avval qimmatroq donaga hujum qilib, uni chekingandan keyin ortidagi donani olishga erishish."],
      ["Discovered attack", "Bir dona chekinganda boshqa donaning hujum chizig'i ochilishi discovered attack deb ataladi."]
    ]
  },
  "endgame-essentials": {
    title: "Endgame Essentials",
    intro: "Dona kamayganda shoh faol donaga aylanadi: shohni markazga olib chiqish va piyodalarni oldinga surish muhim.",
    sections: [
      ["King activity", "Endshpilda shohingizni faol kataklarga olib chiqing."],
      ["Passed pawn", "Oldinda dushman piyodasi bo'lmagan o'tkinchi piyoda katta kuchga ega."],
      ["Basic checkmate", "Yolg'iz shohni mat qilish uchun qolgan donalaringizni hamkorlikda ishlating."]
    ]
  },
  "prevent-castling": {
    title: "Prevent Castling",
    intro: "Rokada huquqi va rokadaga ruxsat beradigan kataklar qachon yo'qolishini tushunib oling.",
    sections: [
      ["King moved", "Shoh avval yurgan bo'lsa, keyin boshlang'ich joyiga qaytsa ham rokada huquqi yo'qoladi."],
      ["Rook moved", "Tura oldin yurgan bo'lsa, o'sha tomon bilan rokada qilib bo'lmaydi."],
      ["Attacked squares", "Shoh hujum ostida turgan bo'lsa yoki o'tadigan katak hujum ostida bo'lsa, tegishli rokada amalga oshmaydi."]
    ]
  }
};

export default function LessonDetail({ user }) {
  const { lessonId } = useParams();
  const [progress, setProgress] = useState(() => loadProgress(user?.id));
  const module = learningModules.find(item => item.id === lessonId);
  const content = lessonContent[lessonId];

  if (!module || !content) {
    return (
      <section className="tool-page">
        <h1>Lesson topilmadi</h1>
        <Link className="lesson-link" to="/learn">← Barcha lessonlarga qaytish</Link>
      </section>
    );
  }

  return (
    <section className="tool-page lesson-detail-page">
      <Link className="back-link" to="/learn">← Learn</Link>
      <div className="lesson-detail-hero">
        <div>
          <div className="eyebrow">LESSON {String(learningModules.findIndex(item => item.id === lessonId) + 1).padStart(2, "0")}</div>
          <h1>{content.title}</h1>
          <p className="lead">{content.intro}</p>
        </div>
        <div className="lesson-detail-icon">{module.icon}</div>
      </div>

      <div className="lesson-detail-layout">
        <div className="lesson-content-card">
          {content.sections.map(([title, text], index) => (
            <article className="lesson-section" key={title}>
              <span>0{index + 1}</span>
              <div><h2>{title}</h2><p>{text}</p></div>
            </article>
          ))}
        </div>
        <aside className="lesson-checklist">
          <h3>Lesson checklist</h3>
          {module.topics.map(topic => {
            const checked = (progress[lessonId] || []).includes(topic);
            const toggle = () => {
              const cur = progress[lessonId] || [];
              const next = { ...progress, [lessonId]: checked ? cur.filter(t => t !== topic) : [...cur, topic] };
              setProgress(next); saveProgress(user?.id, next);
            };
            return <label key={topic}><input type="checkbox" checked={checked} onChange={toggle} /> <span>{topic}</span></label>;
          })}
          <div className="lesson-complete-card">{(progress[lessonId] || []).length >= module.topics.length ? "✓ Dars tugallandi! Keyingi modulga o'ting." : "Barcha mavzularni o'qib bo'lgach, keyingi modulega o'ting."}</div>
          <Link className="hero-play full" to="/play">Play to practice →</Link>
        </aside>
      </div>
    </section>
  );
}
