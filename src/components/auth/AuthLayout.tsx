import { useEffect, useMemo, useState } from "react";
import AuthHero from "./AuthHero";
import MemoryBubble from "./MemoryBubble";
import type { MemoryBubbleModel } from "./types";

const BASE_BUBBLES: Omit<MemoryBubbleModel, "left">[] = [
  { id: "b1", text: "Em 2002 eu atravessei o país para recomeçar.", width: 224, top: "12%", rotate: -0.7, depth: "front" },
  { id: "b2", text: "O dia em que minha filha nasceu mudou tudo.", width: 216, top: "31%", rotate: -1.5, depth: "back" },
  { id: "b3", text: "Meu pai me ensinou a andar de bicicleta aos 6 anos.", width: 238, top: "30%", rotate: 0.8, depth: "mid" },
  { id: "b4", text: "Perdi tudo. E foi assim que comecei de novo.", width: 232, top: "61%", rotate: -0.6, depth: "front" },
  { id: "b5", text: "Cada memória que guardamos também nos guarda.", width: 228, top: "84%", rotate: 0.5, depth: "mid" },
  { id: "b6", text: "Toda vida carrega capítulos que o mundo ainda não ouviu.", width: 260, top: "91%", rotate: -0.8, depth: "front" },
  { id: "b7", text: "A HDUD nasceu de uma pergunta: meu filho saberá quem eu fui?", width: 274, top: "87%", rotate: 1.1, depth: "back" },
  { id: "b8", text: "Cada vida carrega algo que merece ser lembrado.", width: 232, top: "68%", rotate: -0.7, depth: "mid" },
];

const FIXED_LEFT = ["39%", "10%", "58%", "10%", "16%", "41%", "61%", "63%"];
const COMPACT_LEFT = ["39%", "10%", "61%", "10%", "16%", "41%", "61%", "64%"];

type Props = {
  children: React.ReactNode;
  showIntro?: boolean;
};

export default function AuthLayout({ children, showIntro = false }: Props) {
  const [compactNotebook, setCompactNotebook] = useState(false);

  useEffect(() => {
    const update = () => setCompactNotebook(window.innerWidth <= 1440 && window.innerWidth > 1080);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const bubbles = useMemo<MemoryBubbleModel[]>(() => {
    const positions = compactNotebook ? COMPACT_LEFT : FIXED_LEFT;
    return BASE_BUBBLES.map((bubble, index) => ({ ...bubble, left: positions[index] }));
  }, [compactNotebook]);

  return (
    <main className="hdud-auth-root">
      {showIntro ? (
        <div className="hdud-auth-intro" aria-hidden="true">
          <svg className="hdud-auth-intro__nautilus" viewBox="0 0 600 600">
            <path d="M304 302c0-16-13-29-29-29-18 0-33 15-33 33 0 22 18 40 40 40 27 0 49-22 49-49 0-33-27-60-60-60-41 0-74 33-74 74 0 50 41 91 91 91 62 0 112-50 112-112 0-76-62-138-138-138-92 0-166 74-166 166 0 111 90 201 201 201 133 0 241-108 241-241" fill="none" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
          </svg>
          <div className="hdud-auth-intro__brand">
            <strong>HDUD</strong>
            <span>Epicentro Vivo das Histórias Humanas</span>
          </div>
        </div>
      ) : null}

      <div className="hdud-auth-root__light" aria-hidden="true" />
      <div className="hdud-auth-nautilus" aria-hidden="true">
        <svg viewBox="0 0 600 600">
          <defs>
            <linearGradient id="hdudAuthSpiralBack" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--hdud-auth-blue-deep)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--hdud-auth-blue-deep)" stopOpacity="0.05" />
            </linearGradient>
            <linearGradient id="hdudAuthSpiralFront" x1="10%" y1="10%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--hdud-auth-blue-light)" stopOpacity="0.82" />
              <stop offset="45%" stopColor="var(--hdud-auth-blue)" stopOpacity="0.58" />
              <stop offset="100%" stopColor="var(--hdud-auth-blue-deep)" stopOpacity="0.32" />
            </linearGradient>
            <filter id="hdudAuthSpiralBlur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7" /></filter>
          </defs>
          <path d="M304 302c0-16-13-29-29-29-18 0-33 15-33 33 0 22 18 40 40 40 27 0 49-22 49-49 0-33-27-60-60-60-41 0-74 33-74 74 0 50 41 91 91 91 62 0 112-50 112-112 0-76-62-138-138-138-92 0-166 74-166 166 0 111 90 201 201 201 133 0 241-108 241-241" fill="none" stroke="url(#hdudAuthSpiralBack)" strokeWidth="38" strokeLinecap="round" filter="url(#hdudAuthSpiralBlur)" />
          <path d="M304 302c0-16-13-29-29-29-18 0-33 15-33 33 0 22 18 40 40 40 27 0 49-22 49-49 0-33-27-60-60-60-41 0-74 33-74 74 0 50 41 91 91 91 62 0 112-50 112-112 0-76-62-138-138-138-92 0-166 74-166 166 0 111 90 201 201 201 133 0 241-108 241-241" fill="none" stroke="url(#hdudAuthSpiralFront)" strokeWidth="14" strokeLinecap="round" />
        </svg>
        <div className="hdud-auth-nautilus__glow" />
      </div>

      <div className="hdud-auth-purpose" aria-hidden="true">
        <div><span /><span /><span /></div>
        <p>Epicentro Vivo<br />das Histórias Humanas</p>
      </div>

      <div className="hdud-auth-memory-layer" aria-hidden="true">
        {bubbles.map((bubble, index) => <MemoryBubble key={bubble.id} bubble={bubble} index={index} />)}
      </div>

      <div className="hdud-auth-shell">
        <div className="hdud-auth-grid">
          <AuthHero />
          <div className="hdud-auth-card-zone">{children}</div>
        </div>
      </div>
    </main>
  );
}
