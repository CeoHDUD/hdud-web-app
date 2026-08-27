// C:\HDUD_DATA\hdud-web-app\src\pages\CognitiveProfilePage.tsx

import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useCognitiveProfileRuntime } from "../hooks/useCognitiveProfileRuntime";

function useIsWide(minWidth = 1180) {
  const [wide, setWide] = React.useState(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia(`(min-width: ${minWidth}px)`).matches;
  });

  React.useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${minWidth}px)`);
    const onChange = () => setWide(mq.matches);

    onChange();

    if ((mq as any).addEventListener) {
      (mq as any).addEventListener("change", onChange);
    } else {
      (mq as any).addListener(onChange);
    }

    return () => {
      if ((mq as any).removeEventListener) {
        (mq as any).removeEventListener("change", onChange);
      } else {
        (mq as any).removeListener(onChange);
      }
    };
  }, [minWidth]);

  return wide;
}

type BlockProps = {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  height?: number;
  tone?: "default" | "deep" | "light" | "field";
};

type SignalProps = {
  label: string;
  value?: string;
  active?: boolean;
};

type LifePoint = {
  year: string;
  text: string;
  x: number;
  y: number;
};

function Pill({ label, glow }: { label: string; glow?: boolean }) {
  return (
    <div
      className={glow ? "hdud-cognitive-pill hdud-cognitive-pill-glow" : "hdud-cognitive-pill"}
      style={{
        padding: "10px 15px",
        borderRadius: 999,
        border: glow ? "1px solid rgba(99,102,241,0.22)" : "1px solid rgba(15,23,42,0.08)",
        background: glow ? "rgba(99,102,241,0.08)" : "rgba(255,255,255,0.76)",
        fontSize: 11,
        fontWeight: 900,
        letterSpacing: 0.3,
        backdropFilter: "blur(10px)",
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </div>
  );
}

function CognitiveSignal({ label, value, active }: SignalProps) {
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        padding: "9px 13px",
        borderRadius: 999,
        border: active ? "1px solid rgba(99,102,241,0.22)" : "1px solid rgba(15,23,42,0.07)",
        background: active
          ? "linear-gradient(135deg, rgba(99,102,241,0.10), rgba(14,165,233,0.08))"
          : "rgba(255,255,255,0.68)",
        boxShadow: active ? "0 14px 38px rgba(99,102,241,0.10)" : "none",
        fontSize: 11,
        fontWeight: 950,
        letterSpacing: 0.45,
        color: "rgba(15,23,42,0.82)",
      }}
    >
      <span
        className={active ? "hdud-cognitive-dot hdud-cognitive-dot-active" : "hdud-cognitive-dot"}
        style={{
          width: 7,
          height: 7,
          borderRadius: 999,
          background: active ? "#6366f1" : "rgba(15,23,42,0.24)",
          boxShadow: active ? "0 0 0 7px rgba(99,102,241,0.08)" : "none",
        }}
      />
      <span>{label}</span>
      {value ? <span style={{ opacity: 0.58 }}>{value}</span> : null}
    </div>
  );
}

function Block({ title, subtitle, children, height, tone = "default" }: BlockProps) {
  const deep = tone === "deep";
  const field = tone === "field";

  const background = deep
    ? "linear-gradient(145deg, rgba(13,20,34,0.99) 0%, rgba(31,42,68,0.98) 58%, rgba(21,60,79,0.94) 100%)"
    : field
      ? "radial-gradient(circle at 48% 46%, rgba(255,255,255,0.99) 0%, rgba(248,250,252,0.96) 44%, rgba(237,242,255,0.88) 100%)"
      : tone === "light"
        ? "linear-gradient(180deg, rgba(255,255,255,0.995) 0%, rgba(248,250,252,0.98) 100%)"
        : "linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(248,250,252,0.94) 100%)";

  return (
    <section
      className="hdud-cognitive-hover hdud-cognitive-block"
      style={{
        position: "relative",
        overflow: "hidden",
        borderRadius: 30,
        minHeight: height || 280,
        border: deep ? "1px solid rgba(255,255,255,0.10)" : "1px solid rgba(15,23,42,0.06)",
        background,
        color: deep ? "#ffffff" : "inherit",
        boxShadow: deep ? "0 34px 120px rgba(15,23,42,0.18)" : "0 30px 100px rgba(15,23,42,0.06)",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: deep
            ? "radial-gradient(circle at 72% 20%, rgba(99,102,241,0.28), transparent 34%), radial-gradient(circle at 16% 84%, rgba(14,165,233,0.20), transparent 42%)"
            : field
              ? "radial-gradient(circle at 50% 48%, rgba(99,102,241,0.08), transparent 34%), radial-gradient(circle at 16% 84%, rgba(14,165,233,0.06), transparent 34%)"
              : "radial-gradient(circle at top right, rgba(99,102,241,0.06), transparent 34%)",
          pointerEvents: "none",
        }}
      />

      <div className="hdud-cognitive-scanline" />

      <div style={{ position: "relative", zIndex: 2, padding: 34 }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 950,
            letterSpacing: 1.3,
            textTransform: "uppercase",
            opacity: deep ? 0.7 : 0.65,
          }}
        >
          {title}
        </div>

        <div
          style={{
            marginTop: 10,
            fontSize: 15,
            lineHeight: 1.7,
            opacity: deep ? 0.82 : 0.8,
            fontWeight: 700,
            maxWidth: 760,
          }}
        >
          {subtitle}
        </div>

        <div style={{ marginTop: 30 }}>{children}</div>
      </div>
    </section>
  );
}

function LifePulseLine({ points, isWide }: { points: LifePoint[]; isWide: boolean }) {
  const path = "M 18 150 L 62 150 L 78 150 L 92 72 L 112 214 L 132 128 L 160 150 L 205 150 L 222 150 L 238 92 L 260 196 L 284 122 L 318 150 L 372 150 L 392 150 L 408 64 L 430 224 L 454 112 L 492 150 L 548 150 L 566 150 L 586 86 L 612 206 L 642 118 L 682 150";
  const softPath = "M 18 150 C 88 118, 126 184, 180 150 C 260 95, 322 197, 386 150 C 464 92, 532 203, 682 150";

  return (
    <div
      style={{
        position: "relative",
        minHeight: isWide ? 340 : 430,
        marginTop: 4,
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 28,
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.56), rgba(248,250,252,0.34)), repeating-linear-gradient(90deg, rgba(99,102,241,0.065) 0 1px, transparent 1px 58px)",
          opacity: 0.72,
        }}
      />

      <svg
        viewBox="0 0 700 300"
        preserveAspectRatio="none"
        style={{
          position: "absolute",
          inset: isWide ? "10px 2px 58px" : "8px 0 170px",
          width: "100%",
          height: isWide ? 250 : 210,
          overflow: "visible",
          filter: "drop-shadow(0 18px 34px rgba(14,165,233,0.18))",
        }}
      >
        <defs>
          <linearGradient id="hdudPulseGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#a5b4fc" />
            <stop offset="48%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#c4b5fd" />
          </linearGradient>
          <filter id="hdudPulseGlow">
            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <path d={softPath} fill="none" stroke="rgba(99,102,241,0.10)" strokeWidth="18" strokeLinecap="round" />
        <path d={path} fill="none" stroke="rgba(14,165,233,0.10)" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        <path
          className="hdud-life-pulse"
          d={path}
          fill="none"
          stroke="url(#hdudPulseGradient)"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#hdudPulseGlow)"
        />
        <path
          className="hdud-life-pulse-secondary"
          d={softPath}
          fill="none"
          stroke="rgba(56,189,248,0.26)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {points.map((point) => (
          <g key={point.year}>
            <circle cx={point.x} cy={point.y} r="8" fill="#ffffff" stroke="#6366f1" strokeWidth="3" />
            <circle className="hdud-point-breathe" cx={point.x} cy={point.y} r="15" fill="none" stroke="rgba(165,180,252,0.38)" strokeWidth="1.4" />
          </g>
        ))}
      </svg>

      <div
        style={{
          position: "relative",
          zIndex: 2,
          display: "grid",
          gridTemplateColumns: isWide ? "repeat(4,minmax(0,1fr))" : "1fr",
          gap: isWide ? 14 : 12,
          paddingTop: isWide ? 256 : 226,
        }}
      >
        {points.map((point) => (
          <div
            key={point.year}
            style={{
              position: "relative",
              overflow: "hidden",
              borderRadius: 22,
              padding: isWide ? "18px 16px 16px" : "15px 16px",
              border: "1px solid rgba(15,23,42,0.065)",
              background: "linear-gradient(180deg, rgba(255,255,255,0.90), rgba(255,255,255,0.72))",
              backdropFilter: "blur(12px)",
              boxShadow: "0 16px 36px rgba(15,23,42,0.045)",
            }}
          >
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                left: 16,
                right: 16,
                top: 0,
                height: 3,
                borderRadius: 999,
                background: "linear-gradient(90deg, rgba(99,102,241,0.56), rgba(14,165,233,0.38), transparent)",
                opacity: .78,
              }}
            />
            <div
              style={{
                fontSize: 24,
                lineHeight: 1,
                fontWeight: 1000,
                letterSpacing: -1.2,
                color: "#1e1b4b",
              }}
            >
              {point.year}
            </div>
            <div
              style={{
                marginTop: 9,
                fontSize: 11.5,
                lineHeight: 1.55,
                fontWeight: 850,
                opacity: 0.74,
              }}
            >
              {point.text}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function LivingNarrativeField({ isWide }: { isWide: boolean }) {
  const fields = [
    { title: "Família", subtitle: "núcleo", left: "18%", top: "36%", size: 112, opacity: 0.86 },
    { title: "Filho", subtitle: "continuidade", left: "21%", top: "68%", size: 116, opacity: 0.9 },
    { title: "Memória", subtitle: "centro vivo", left: "50%", top: "43%", size: 172, opacity: 1 },
    { title: "Construção", subtitle: "ação", left: "50%", top: "79%", size: 112, opacity: 0.92 },
    { title: "Legado", subtitle: "direção", left: "82%", top: "36%", size: 112, opacity: 0.86 },
    { title: "Pertencimento", subtitle: "campo", left: "79%", top: "68%", size: 116, opacity: 0.9 },
  ];

  return (
    <div
      style={{
        position: "relative",
        minHeight: isWide ? 382 : 560,
        marginTop: -8,
      }}
    >
      <div className="hdud-field-vignette" />
      <div className="hdud-field-thread hdud-field-thread-a" />
      <div className="hdud-field-thread hdud-field-thread-b" />
      <div className="hdud-field-thread hdud-field-thread-c" />

      <svg
        viewBox="0 0 640 360"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          opacity: 0.72,
        }}
      >
        <defs>
          <radialGradient id="hdudFieldAura" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="rgba(99,102,241,0.20)" />
            <stop offset="58%" stopColor="rgba(14,165,233,0.08)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </radialGradient>
        </defs>
        <ellipse cx="320" cy="178" rx="235" ry="122" fill="url(#hdudFieldAura)" />
        <path d="M 90 132 C 196 70, 252 135, 320 175 C 394 218, 466 284, 556 234" fill="none" stroke="rgba(99,102,241,0.17)" strokeWidth="1.8" />
        <path d="M 96 242 C 208 288, 260 238, 322 178 C 396 108, 480 92, 554 132" fill="none" stroke="rgba(14,165,233,0.14)" strokeWidth="1.8" />
        <path d="M 158 302 C 228 176, 284 154, 322 178 C 384 216, 412 238, 510 302" fill="none" stroke="rgba(124,58,237,0.12)" strokeWidth="1.5" />
      </svg>

      {fields.map((field) => {
        const central = field.title === "Memória";
        return (
          <div
            key={field.title}
            className={central ? "hdud-presence-orb hdud-presence-orb-center" : "hdud-presence-orb"}
            style={{
              position: "absolute",
              left: isWide ? field.left : central ? "50%" : field.left,
              top: isWide ? field.top : field.top,
              width: isWide ? field.size : central ? 172 : 118,
              height: isWide ? field.size : central ? 172 : 118,
              transform: "translate(-50%, -50%)",
              opacity: field.opacity,
              borderRadius: 999,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              padding: 18,
              boxSizing: "border-box",
              border: central ? "1px solid rgba(99,102,241,0.22)" : "1px solid rgba(15,23,42,0.055)",
              background: central
                ? "radial-gradient(circle at 40% 32%, rgba(255,255,255,1), rgba(238,242,255,0.98) 58%, rgba(219,234,254,0.70) 100%)"
                : "radial-gradient(circle at 42% 30%, rgba(255,255,255,0.99), rgba(255,255,255,0.75) 70%, rgba(238,242,255,0.42) 100%)",
              boxShadow: central
                ? "0 34px 100px rgba(99,102,241,0.18), inset 0 0 58px rgba(99,102,241,0.10)"
                : "0 22px 70px rgba(15,23,42,0.055), inset 0 0 42px rgba(255,255,255,0.74)",
            }}
          >
            <div>
              <div style={{ fontSize: central ? 18 : 13, fontWeight: 1000, letterSpacing: central ? -0.9 : -0.35 }}>
                {field.title}
              </div>
              <div style={{ marginTop: 8, fontSize: central ? 12 : 10.5, lineHeight: 1.45, opacity: 0.58, fontWeight: 850 }}>
                {field.subtitle}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function EmotionalGravityField({ gravity }: { gravity: string[][] }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr",
        gap: 16,
      }}
    >
      {gravity.map(([label, value], index) => (
        <div
          key={label}
          className="hdud-emotional-field"
          style={{
            position: "relative",
            overflow: "hidden",
            borderRadius: 24,
            padding: "22px 20px 20px",
            minHeight: 96,
            background:
              index === 0
                ? "radial-gradient(circle at 82% 50%, rgba(14,165,233,0.18), transparent 34%), linear-gradient(135deg, rgba(99,102,241,0.10), rgba(255,255,255,0.72))"
                : "linear-gradient(135deg, rgba(255,255,255,0.76), rgba(248,250,252,0.68))",
            border: index === 0 ? "1px solid rgba(99,102,241,0.15)" : "1px solid rgba(15,23,42,0.06)",
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "52%",
              top: "50%",
              width: value,
              height: 80,
              transform: "translateY(-50%)",
              borderRadius: 999,
              background: "linear-gradient(90deg, rgba(99,102,241,0.18), rgba(14,165,233,0.16))",
              filter: "blur(18px)",
              opacity: 0.75,
            }}
          />

          <div
            style={{
              position: "relative",
              zIndex: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 18,
            }}
          >
            <div>
              <div style={{ fontSize: 15, fontWeight: 1000, letterSpacing: -0.4 }}>{label}</div>
              <div style={{ marginTop: 7, fontSize: 11.5, lineHeight: 1.55, opacity: 0.62, fontWeight: 750 }}>
                campo emocional recorrente
              </div>
            </div>
            <div
              style={{
                minWidth: 62,
                textAlign: "right",
                fontSize: 20,
                fontWeight: 1000,
                letterSpacing: -0.7,
              }}
            >
              {value}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}


type RuntimeEvidenceItem = {
  label?: string;
  source?: string;
  count?: number;
  raw?: unknown;
};

function runtimeText(value: unknown, fallback = "—") {
  if (value == null) return fallback;
  if (typeof value === "string") {
    const clean = value.trim();
    return clean || fallback;
  }
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return fallback;
}

function runtimeTitle(item: any, fallback: string) {
  return runtimeText(
    item?.title || item?.memory_title || item?.chapter_title || item?.name || item?.label || item?.theme || item?.symbol,
    fallback
  );
}

function runtimeSummary(item: any, fallback: string) {
  return runtimeText(
    item?.summary || item?.description || item?.preview || item?.narrative_summary || item?.reason || item?.insight,
    fallback
  );
}

function runtimeScore(item: any, fallback = "evidência") {
  const value = item?.score ?? item?.impact_score ?? item?.identity_weight ?? item?.narrative_weight ?? item?.weight ?? item?.relevance ?? item?.importance;
  if (value == null) return fallback;
  const numberValue = Number(value);
  if (!Number.isFinite(numberValue)) return runtimeText(value, fallback);
  const normalized = numberValue <= 1 && numberValue > 0 ? Math.round(numberValue * 100) : Math.round(numberValue);
  return `${Math.max(0, Math.min(100, normalized))}%`;
}

function RuntimeEmptyState({ label }: { label: string }) {
  return (
    <div
      style={{
        borderRadius: 24,
        padding: 22,
        background: "rgba(255,255,255,0.68)",
        border: "1px solid rgba(15,23,42,0.06)",
        fontSize: 13,
        lineHeight: 1.7,
        fontWeight: 800,
        opacity: 0.72,
      }}
    >
      {label}
    </div>
  );
}

function NarrativeResonancePanel({ items, isWide }: { items: any[]; isWide: boolean }) {
  if (!items.length) {
    return <RuntimeEmptyState label="As memórias formadoras aparecerão aqui quando o motor de ressonância retornar evidências suficientes." />;
  }

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: isWide ? "repeat(2,minmax(0,1fr))" : "1fr",
        gap: 16,
      }}
    >
      {items.slice(0, 6).map((item, index) => {
        const key = String(item?.memory_id || item?.id || item?.title || index);
        return (
          <div
            key={key}
            style={{
              position: "relative",
              overflow: "hidden",
              borderRadius: 24,
              padding: 22,
              minHeight: 148,
              background:
                index === 0
                  ? "radial-gradient(circle at 82% 20%, rgba(14,165,233,0.16), transparent 34%), linear-gradient(135deg, rgba(99,102,241,0.10), rgba(255,255,255,0.82))"
                  : "linear-gradient(180deg, rgba(255,255,255,0.82), rgba(248,250,252,0.70))",
              border: index === 0 ? "1px solid rgba(99,102,241,0.16)" : "1px solid rgba(15,23,42,0.06)",
              boxShadow: index === 0 ? "0 24px 70px rgba(99,102,241,0.10)" : "0 16px 44px rgba(15,23,42,0.045)",
            }}
          >
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                right: -34,
                bottom: -44,
                width: 142,
                height: 142,
                borderRadius: 999,
                background: "rgba(99,102,241,0.08)",
              }}
            />

            <div style={{ position: "relative", zIndex: 2 }}>
              <div style={{ fontSize: 11, fontWeight: 950, letterSpacing: 1.1, textTransform: "uppercase", opacity: 0.58 }}>
                Memória formadora • {runtimeScore(item)}
              </div>
              <div style={{ marginTop: 10, fontSize: 19, lineHeight: 1.18, fontWeight: 1000, letterSpacing: -0.8 }}>
                {runtimeTitle(item, `Memória ${index + 1}`)}
              </div>
              <div style={{ marginTop: 12, fontSize: 12.5, lineHeight: 1.65, fontWeight: 750, opacity: 0.68 }}>
                {runtimeSummary(item, "Ressonância detectada a partir das memórias reais do autor.")}
              </div>
              <div style={{ marginTop: 16, display: "flex", flexWrap: "wrap", gap: 8 }}>
                <Pill label="Impacto identitário" glow={index === 0} />
                <Pill label="Ver evidências" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function FundamentalChaptersPanel({ items }: { items: any[] }) {
  if (!items.length) {
    return <RuntimeEmptyState label="Os capítulos fundamentais aparecerão aqui quando houver estrutura de livro/capítulos suficiente para análise." />;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {items.slice(0, 7).map((item, index) => {
        const key = String(item?.chapter_id || item?.id || item?.title || index);
        return (
          <div
            key={key}
            style={{
              display: "grid",
              gridTemplateColumns: "42px 1fr auto",
              gap: 16,
              alignItems: "center",
              borderRadius: 22,
              padding: "17px 18px",
              background: index === 0 ? "rgba(99,102,241,0.08)" : "rgba(255,255,255,0.72)",
              border: index === 0 ? "1px solid rgba(99,102,241,0.14)" : "1px solid rgba(15,23,42,0.06)",
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 14,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: index === 0 ? "linear-gradient(135deg,#6366f1,#0ea5e9)" : "rgba(99,102,241,0.10)",
                color: index === 0 ? "#fff" : "#312e81",
                fontSize: 12,
                fontWeight: 1000,
              }}
            >
              {String(index + 1).padStart(2, "0")}
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 1000, letterSpacing: -0.45 }}>
                {runtimeTitle(item, `Capítulo ${index + 1}`)}
              </div>
              <div style={{ marginTop: 6, fontSize: 11.5, lineHeight: 1.55, fontWeight: 750, opacity: 0.62 }}>
                {runtimeSummary(item, "Capítulo conectado à estrutura autobiográfica do autor.")}
              </div>
            </div>
            <div style={{ fontSize: 18, fontWeight: 1000, letterSpacing: -0.7, color: "#312e81" }}>
              {runtimeScore(item)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CognitiveSynthesisPanel({ text }: { text: string }) {
  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        borderRadius: 28,
        padding: "30px 30px 28px",
        minHeight: 250,
        maxWidth: "100%",
        boxSizing: "border-box",
        background:
          "radial-gradient(circle at 86% 16%, rgba(14,165,233,0.16), transparent 34%), radial-gradient(circle at 10% 92%, rgba(99,102,241,0.14), transparent 38%), linear-gradient(145deg, rgba(13,20,34,0.99), rgba(30,41,59,0.97))",
        border: "1px solid rgba(255,255,255,0.10)",
        color: "#fff",
        boxShadow: "0 34px 120px rgba(15,23,42,0.18)",
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: 30,
          right: 30,
          top: 0,
          height: 1,
          background: "linear-gradient(90deg, transparent, rgba(165,180,252,0.52), transparent)",
        }}
      />
      <div style={{ position: "relative", zIndex: 2 }}>
        <div style={{ fontSize: 11, fontWeight: 950, letterSpacing: 1.2, textTransform: "uppercase", opacity: 0.72 }}>
          Síntese baseada em evidências
        </div>
        <div style={{ marginTop: 18, fontSize: 18, lineHeight: 1.9, fontWeight: 750, opacity: 0.9, maxWidth: 920, overflowWrap: "anywhere" }}>
          {text || "Os registros ainda não possuem densidade suficiente para uma síntese cognitiva consolidada."}
        </div>
        <div style={{ marginTop: 22, display: "flex", flexWrap: "wrap", gap: 10 }}>
          <CognitiveSignal label="Sem diagnóstico" active />
          <CognitiveSignal label="Sem personalidade sintética" active />
          <CognitiveSignal label="Rastreável" value="evidências" />
        </div>
      </div>
    </div>
  );
}

function EvidencePanel({ items, isWide }: { items: RuntimeEvidenceItem[]; isWide: boolean }) {
  if (!items.length) {
    return <RuntimeEmptyState label="O painel de evidências será preenchido conforme os motores cognitivos retornarem origem, memórias, capítulos e eventos." />;
  }

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: isWide ? "repeat(3,minmax(0,1fr))" : "1fr",
        gap: 14,
      }}
    >
      {items.slice(0, 9).map((item, index) => (
        <div
          key={`${item.label || item.source || "evidence"}-${index}`}
          style={{
            position: "relative",
            overflow: "hidden",
            borderRadius: 22,
            padding: 18,
            minHeight: 118,
            background: "rgba(255,255,255,0.72)",
            border: "1px solid rgba(15,23,42,0.06)",
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              right: -28,
              top: -32,
              width: 96,
              height: 96,
              borderRadius: 999,
              background: "rgba(14,165,233,0.08)",
            }}
          />
          <div style={{ position: "relative", zIndex: 2 }}>
            <div style={{ fontSize: 11, fontWeight: 950, letterSpacing: 1, textTransform: "uppercase", opacity: 0.56 }}>
              Evidência disponível
            </div>
            <div style={{ marginTop: 9, fontSize: 15, fontWeight: 1000, letterSpacing: -0.45 }}>
              {runtimeText(item.label, `Motor ${index + 1}`)}
            </div>
            <div style={{ marginTop: 8, fontSize: 11.5, lineHeight: 1.55, fontWeight: 750, opacity: 0.62 }}>
              Origem: {runtimeText(item.source, "runtime cognitivo")}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function CognitiveProfilePage() {
  const navigate = useNavigate();
  const isWide = useIsWide();
  const runtime = useCognitiveProfileRuntime();
  
  console.log("HDUD_RUNTIME", {
	  lifeEras: runtime.lifeEras,
	  chapters: runtime.chapters,
	});

  const styles = useMemo(() => {
    return `
      .hdud-cognitive-shell {
        position: relative;
        isolation: isolate;
        overflow-x: hidden;
      }

      .hdud-cognitive-shell * {
        min-width: 0;
        box-sizing: border-box;
      }

      .hdud-cognitive-shell::before {
        content: "";
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: -2;
        background:
          radial-gradient(circle at 18% 8%, rgba(99,102,241,0.08), transparent 30%),
          radial-gradient(circle at 84% 16%, rgba(14,165,233,0.07), transparent 28%),
          radial-gradient(circle at 50% 100%, rgba(124,58,237,0.045), transparent 40%);
      }

      .hdud-cognitive-shell::after {
        content: "";
        position: fixed;
        left: 50%;
        top: 0;
        width: min(920px, 68vw);
        height: 100%;
        transform: translateX(-50%);
        pointer-events: none;
        z-index: -1;
        background:
          linear-gradient(180deg, rgba(255,255,255,0.28), transparent 22%, rgba(99,102,241,0.025) 56%, transparent),
          radial-gradient(ellipse at 50% 22%, rgba(99,102,241,0.055), transparent 42%),
          radial-gradient(ellipse at 50% 76%, rgba(14,165,233,0.045), transparent 38%);
        opacity: .9;
      }

      .hdud-hero-atmosphere {
        position: absolute;
        inset: 0;
        pointer-events: none;
        background:
          radial-gradient(ellipse at 26% 34%, rgba(255,255,255,0.68), transparent 38%),
          radial-gradient(ellipse at 72% 42%, rgba(99,102,241,0.075), transparent 36%),
          linear-gradient(115deg, transparent 0%, rgba(14,165,233,0.035) 50%, transparent 100%);
        animation: hdud-atmosphere-breathe 9s ease-in-out infinite;
      }

      .hdud-hero-memory-thread {
        position: absolute;
        left: 58px;
        right: 58px;
        bottom: 42px;
        height: 1px;
        pointer-events: none;
        background: linear-gradient(90deg, transparent, rgba(99,102,241,0.18), rgba(14,165,233,0.13), transparent);
        opacity: .62;
      }

      .hdud-flow-thread {
        position: absolute;
        left: 50%;
        top: 700px;
        bottom: 72px;
        width: 1px;
        transform: translateX(-50%);
        pointer-events: none;
        background: linear-gradient(180deg, transparent, rgba(99,102,241,0.10), rgba(14,165,233,0.08), transparent);
        opacity: .55;
        z-index: 0;
      }

      .hdud-cognitive-hover {
        transition:
          transform .18s ease,
          box-shadow .18s ease,
          border-color .18s ease;
      }

      .hdud-cognitive-hover:hover {
        transform: translateY(-2px);
        box-shadow: 0 34px 110px rgba(15,23,42,0.10);
        border-color: rgba(99,102,241,0.12);
      }

      .hdud-cognitive-orb {
        position: absolute;
        border-radius: 999px;
        filter: blur(80px);
        opacity: .22;
        pointer-events: none;
        animation: hdud-orb-drift 18s ease-in-out infinite alternate;
      }

      .hdud-cognitive-orb-slow {
        animation-duration: 24s;
      }

      .hdud-cognitive-pulse-ring {
        position: absolute;
        border-radius: 999px;
        border: 1px solid rgba(99,102,241,0.12);
        animation: hdud-ring-pulse 5.8s ease-in-out infinite;
        pointer-events: none;
      }

      .hdud-cognitive-pulse-ring:nth-child(2) {
        animation-delay: 1.3s;
      }

      .hdud-cognitive-pulse-ring:nth-child(3) {
        animation-delay: 2.6s;
      }

      .hdud-cognitive-block::after {
        content: "";
        position: absolute;
        left: 34px;
        right: 34px;
        top: 0;
        height: 1px;
        background: linear-gradient(90deg, transparent, rgba(99,102,241,0.20), transparent);
        opacity: .65;
      }

      .hdud-cognitive-scanline {
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, transparent 0%, rgba(99,102,241,0.025) 48%, transparent 100%);
        transform: translateY(-100%);
        animation: hdud-scan 9s ease-in-out infinite;
        pointer-events: none;
        opacity: .65;
      }

      .hdud-cognitive-pill {
        transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;
      }

      .hdud-cognitive-pill:hover {
        transform: translateY(-1px);
        box-shadow: 0 12px 30px rgba(15,23,42,0.08);
        border-color: rgba(99,102,241,0.16) !important;
      }

      .hdud-cognitive-pill-glow {
        box-shadow: 0 14px 40px rgba(99,102,241,0.08);
      }

      .hdud-cognitive-dot-active {
        animation: hdud-dot-breathe 2.6s ease-in-out infinite;
      }

      .hdud-life-pulse {
        stroke-dasharray: 980;
        stroke-dashoffset: 980;
        animation: hdud-life-draw 3.2s ease-out forwards, hdud-life-glow 4.8s ease-in-out infinite 3.2s;
      }

      .hdud-life-pulse-secondary {
        stroke-dasharray: 700;
        stroke-dashoffset: 700;
        animation: hdud-life-draw 4.2s ease-out forwards 0.3s;
      }

      .hdud-point-breathe {
        animation: hdud-point-breathe 2.8s ease-in-out infinite;
      }

      .hdud-field-vignette {
        position: absolute;
        inset: 0;
        border-radius: 30px;
        background:
          radial-gradient(circle at 50% 48%, rgba(255,255,255,0), rgba(255,255,255,0.52) 68%),
          radial-gradient(circle at 50% 50%, rgba(99,102,241,0.08), transparent 44%);
        pointer-events: none;
      }

      .hdud-field-thread {
        position: absolute;
        height: 1px;
        left: 7%;
        right: 7%;
        top: 50%;
        background: linear-gradient(90deg, transparent, rgba(99,102,241,0.22), rgba(14,165,233,0.16), transparent);
        transform-origin: center;
        opacity: .75;
      }

      .hdud-field-thread-a {
        transform: rotate(14deg);
      }

      .hdud-field-thread-b {
        transform: rotate(-17deg);
      }

      .hdud-field-thread-c {
        transform: rotate(0deg);
        opacity: .45;
      }

      .hdud-presence-orb {
        animation: hdud-presence-float 7.5s ease-in-out infinite alternate;
      }

      .hdud-presence-orb:nth-of-type(2n) {
        animation-duration: 9.2s;
      }

      .hdud-presence-orb-center {
        animation: hdud-presence-center 5.8s ease-in-out infinite;
      }

      .hdud-emotional-field {
        transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease;
      }

      .hdud-emotional-field:hover {
        transform: translateY(-2px);
        border-color: rgba(99,102,241,0.15) !important;
        box-shadow: 0 18px 48px rgba(15,23,42,0.07);
      }

      @keyframes hdud-atmosphere-breathe {
        0%, 100% { opacity: .62; transform: scale(1); }
        50% { opacity: .92; transform: scale(1.018); }
      }

      @keyframes hdud-orb-drift {
        0% { transform: translate3d(0,0,0) scale(1); }
        100% { transform: translate3d(-18px,18px,0) scale(1.05); }
      }

      @keyframes hdud-ring-pulse {
        0%, 100% { transform: scale(.92); opacity: .20; }
        50% { transform: scale(1.06); opacity: .46; }
      }

      @keyframes hdud-scan {
        0%, 72%, 100% { transform: translateY(-100%); opacity: 0; }
        78% { opacity: .55; }
        90% { transform: translateY(100%); opacity: 0; }
      }

      @keyframes hdud-dot-breathe {
        0%, 100% { transform: scale(1); opacity: .9; }
        50% { transform: scale(1.32); opacity: 1; }
      }

      @keyframes hdud-life-draw {
        to { stroke-dashoffset: 0; }
      }

      @keyframes hdud-life-glow {
        0%, 100% { opacity: .88; }
        50% { opacity: 1; }
      }

      @keyframes hdud-point-breathe {
        0%, 100% { transform: scale(.88); opacity: .32; transform-origin: center; }
        50% { transform: scale(1.18); opacity: .74; transform-origin: center; }
      }

      @keyframes hdud-presence-float {
        0% { margin-top: 0; filter: blur(0); }
        100% { margin-top: -8px; filter: blur(.08px); }
      }

      @keyframes hdud-presence-center {
        0%, 100% { transform: translate(-50%, -50%) scale(1); }
        50% { transform: translate(-50%, -50%) scale(1.025); }
      }
    `;
  }, []);

  const identityStats = runtime.identityStats;
  const persistentSymbols = runtime.persistentSymbols;
  const lifeEras = runtime.lifeEras;
  const lifeLine: LifePoint[] = runtime.lifeLine;
  const gravity = runtime.gravity;

  return (
    <div
      className="hdud-page hdud-cognitive-shell"
      style={{
        minHeight: "100%",
        overflowX: "hidden",
      }}
    >
      <style>{styles}</style>
      {isWide ? <div className="hdud-flow-thread" aria-hidden="true" /> : null}

      <div
        style={{
          width: "100%",
          maxWidth: 1320,
          margin: "0 auto",
          padding: isWide ? "20px 0 80px" : "14px 14px 40px",
          boxSizing: "border-box",
          overflowX: "hidden",
        }}
      >
        <section
          className="hdud-cognitive-hover"
          style={{
            position: "relative",
            overflow: "hidden",
            borderRadius: 42,
            minHeight: isWide ? 660 : 560,
            padding: isWide ? "72px 72px 60px" : "34px 26px",
            border: "1px solid rgba(99,102,241,0.12)",
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.985) 0%, rgba(248,250,252,0.95) 100%)",
            boxShadow: "0 40px 140px rgba(15,23,42,0.08)",
          }}
        >
          <div className="hdud-hero-atmosphere" />
          <div className="hdud-hero-memory-thread" />
          <div
            className="hdud-cognitive-orb"
            style={{
              width: 420,
              height: 420,
              top: -180,
              right: -80,
              background: "#6366f1",
            }}
          />

          <div
            className="hdud-cognitive-orb hdud-cognitive-orb-slow"
            style={{
              width: 340,
              height: 340,
              bottom: -140,
              left: -100,
              background: "#0ea5e9",
            }}
          />

          {isWide ? (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                right: 72,
                top: 92,
                width: 360,
                height: 360,
                borderRadius: 999,
                opacity: 0.92,
              }}
            >
              <div className="hdud-cognitive-pulse-ring" style={{ inset: 22 }} />
              <div className="hdud-cognitive-pulse-ring" style={{ inset: 70 }} />
              <div className="hdud-cognitive-pulse-ring" style={{ inset: 118 }} />
              <div
                style={{
                  position: "absolute",
                  inset: 142,
                  borderRadius: 999,
                  background: "linear-gradient(135deg, rgba(99,102,241,0.22), rgba(14,165,233,0.20))",
                  boxShadow: "0 0 80px rgba(99,102,241,0.24)",
                }}
              />
            </div>
          ) : null}

          <div
            style={{
              position: "relative",
              zIndex: 2,
              maxWidth: 980,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                width: "fit-content",
                padding: "10px 15px",
                borderRadius: 999,
                border: "1px solid rgba(99,102,241,0.18)",
                background: "rgba(99,102,241,0.08)",
                fontSize: 11,
                fontWeight: 950,
                letterSpacing: 1.3,
                textTransform: "uppercase",
              }}
            >
              <span
                className="hdud-cognitive-dot-active"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  background: "#6366f1",
                  boxShadow: "0 0 0 7px rgba(99,102,241,0.08)",
                }}
              />
              Cognitive Runtime v2
            </div>

            <div
              style={{
                marginTop: 36,
                fontSize: isWide ? 78 : 42,
                lineHeight: 0.96,
                fontWeight: 1000,
                letterSpacing: isWide ? -5 : -2.2,
                maxWidth: 980,
              }}
            >
              Sua identidade agora possui presença narrativa visual.
            </div>

            <div
              style={{
                marginTop: 34,
                maxWidth: 760,
                fontSize: isWide ? 19 : 15,
                lineHeight: 1.95,
                opacity: 0.8,
                fontWeight: 700,
              }}
            >
              Continuidade autobiográfica, símbolos persistentes,
              relações centrais e turning points organizados
              como experiência emocional viva.
            </div>

            <div
              style={{
                marginTop: 32,
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                maxWidth: 860,
              }}
            >
              <CognitiveSignal label="Runtime ativo" value="live" active />
              <CognitiveSignal label="Sem dados artificiais" active />
              <CognitiveSignal label="Fonte narrativa" value="backend" />
            </div>

            <div
              style={{
                marginTop: 28,
                display: "flex",
                flexWrap: "wrap",
                gap: 12,
                maxWidth: 760,
              }}
            >
              <Pill label="Longitudinal Cognition" glow />
              <Pill label="Narrative Continuity" glow />
              <Pill label="Temporal Identity" />
            </div>

            <div
              style={{
                marginTop: 58,
                display: "flex",
                gap: 14,
                flexWrap: "wrap",
              }}
            >
              <button
                className="hdud-btn hdud-btn-primary"
                style={{
                  borderRadius: 18,
                  padding: "14px 22px",
                  fontWeight: 950,
                }}
                onClick={() => navigate("/life-timeline")}
              >
                Explorar Timeline
              </button>

              <button
                className="hdud-btn"
                style={{
                  borderRadius: 18,
                  padding: "14px 22px",
                  background: "rgba(255,255,255,0.78)",
                  border: "1px solid rgba(15,23,42,0.10)",
                  fontWeight: 950,
                }}
                onClick={() => navigate("/dashboard")}
              >
                Voltar ao Dashboard
              </button>
            </div>
          </div>
        </section>

        {runtime.loading ? (
          <div
            style={{
              marginTop: 20,
              padding: 16,
              borderRadius: 20,
              background: "rgba(99,102,241,0.06)",
              border: "1px solid rgba(99,102,241,0.12)",
              fontWeight: 800,
              color: "rgba(15,23,42,0.78)",
              boxShadow: "0 18px 44px rgba(15,23,42,0.045)",
            }}
          >
            Construindo perfil cognitivo...
          </div>
        ) : null}

        {runtime.error ? (
          <div
            style={{
              marginTop: 20,
              padding: 16,
              borderRadius: 20,
              background: "rgba(239,68,68,0.06)",
              border: "1px solid rgba(239,68,68,0.15)",
              fontWeight: 800,
              color: "rgba(127,29,29,0.86)",
              boxShadow: "0 18px 44px rgba(127,29,29,0.045)",
            }}
          >
            {runtime.error}
          </div>
        ) : null}

        {runtime.warnings.length ? (
          <div
            style={{
              marginTop: 14,
              padding: 14,
              borderRadius: 18,
              background: "rgba(245,158,11,0.06)",
              border: "1px solid rgba(245,158,11,0.16)",
              fontSize: 12,
              lineHeight: 1.6,
              fontWeight: 750,
              color: "rgba(120,53,15,0.86)",
            }}
          >
            Alguns motores cognitivos ainda não retornaram dados completos. A página continuará usando apenas evidências disponíveis.
          </div>
        ) : null}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: isWide ? "repeat(12,minmax(0,1fr))" : "1fr",
            gap: 26,
            marginTop: 34,
          }}
        >
          <div style={{ gridColumn: isWide ? "span 8" : "span 1", minWidth: 0 }}>
            <Block
              title="Identidade Narrativa"
              subtitle="A continuidade autobiográfica revela padrões persistentes de identidade ao longo do tempo."
              height={430}
            >
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                <Pill label="Transformação" glow />
                <Pill label="Memória viva" glow />
                <Pill label="Pertencimento" />
                <Pill label="Reconstrução" />
              </div>

              <div
                style={{
                  marginTop: 42,
                  display: "grid",
                  gridTemplateColumns: isWide ? "repeat(3,minmax(0,1fr))" : "1fr",
                  gap: 18,
                }}
              >
                {identityStats.map(([v, l]) => (
                  <div
                    key={l}
                    style={{
                      position: "relative",
                      overflow: "hidden",
                      borderRadius: 24,
                      padding: 26,
                      background: "rgba(255,255,255,0.72)",
                      border: "1px solid rgba(15,23,42,0.06)",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        inset: "auto -30px -42px auto",
                        width: 120,
                        height: 120,
                        borderRadius: 999,
                        background: "rgba(99,102,241,0.07)",
                      }}
                    />
                    <div
                      style={{
                        position: "relative",
                        fontSize: 42,
                        lineHeight: 1,
                        fontWeight: 1000,
                        letterSpacing: -2,
                      }}
                    >
                      {v}
                    </div>

                    <div
                      style={{
                        position: "relative",
                        marginTop: 12,
                        fontSize: 13,
                        opacity: 0.72,
                        fontWeight: 800,
                      }}
                    >
                      {l}
                    </div>
                  </div>
                ))}
              </div>
            </Block>
          </div>

          <div style={{ gridColumn: isWide ? "span 4" : "span 1", minWidth: 0 }}>
            <Block
              title="Símbolos Persistentes"
              subtitle="Elementos recorrentes identificados ao longo da trajetória."
              height={430}
              tone="light"
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {persistentSymbols.map((x, index) => (
                  <div
                    key={x}
                    style={{
                      borderRadius: 20,
                      padding: "18px 18px",
                      background: index < 2 ? "rgba(99,102,241,0.07)" : "rgba(255,255,255,0.76)",
                      border: index < 2 ? "1px solid rgba(99,102,241,0.12)" : "1px solid rgba(15,23,42,0.06)",
                      fontWeight: 800,
                      lineHeight: 1.6,
                      fontSize: 13,
                    }}
                  >
                    {x}
                  </div>
                ))}
              </div>
            </Block>
          </div>

          <div style={{ gridColumn: isWide ? "span 5" : "span 1", minWidth: 0 }}>
            <Block title="Eras da Vida" subtitle="Macro fases estruturais detectadas pelo runtime cognitivo." height={540}>
              <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                {lifeEras.map(([t, s], index) => (
                  <div
                    key={t}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "34px 1fr",
                      gap: 16,
                      paddingBottom: 22,
                      borderBottom: index === lifeEras.length - 1 ? "0" : "1px solid rgba(15,23,42,0.06)",
                    }}
                  >
                    <div
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 999,
                        marginTop: 1,
                        background: index === lifeEras.length - 1 ? "linear-gradient(135deg,#6366f1,#0ea5e9)" : "rgba(99,102,241,0.10)",
                        border: "1px solid rgba(99,102,241,0.16)",
                        boxShadow: index === lifeEras.length - 1 ? "0 16px 34px rgba(99,102,241,0.24)" : "none",
                      }}
                    />
                    <div>
                      <div
                        style={{
                          fontSize: 22,
                          fontWeight: 1000,
                          letterSpacing: -1,
                        }}
                      >
                        {t}
                      </div>

                      <div
                        style={{
                          marginTop: 10,
                          fontSize: 13,
                          lineHeight: 1.9,
                          opacity: 0.74,
                          fontWeight: 700,
                        }}
                      >
                        {s}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Block>
          </div>

          <div style={{ gridColumn: isWide ? "span 7" : "span 1", minWidth: 0 }}>
            <Block
              title="Linha da Vida"
              subtitle="Sinal vital autobiográfico: picos, rupturas, continuidade e reconstrução ao longo do tempo."
              height={540}
              tone="light"
            >
              <LifePulseLine points={lifeLine} isWide={isWide} />
            </Block>
          </div>

          <div style={{ gridColumn: isWide ? "span 6" : "span 1", minWidth: 0 }}>
            <Block
              title="Living Narrative Field"
              subtitle="Campo autobiográfico das presenças, símbolos e forças que orbitam a identidade."
              height={520}
              tone="field"
            >
              <LivingNarrativeField isWide={isWide} />
            </Block>
          </div>

          <div style={{ gridColumn: isWide ? "span 6" : "span 1", minWidth: 0 }}>
            <Block
              title="Gravidade Existencial"
              subtitle="Campos emocionais dominantes detectados na estrutura narrativa."
              height={520}
            >
              <EmotionalGravityField gravity={gravity} />
            </Block>
          </div>

          <div style={{ gridColumn: isWide ? "span 7" : "span 1", minWidth: 0 }}>
            <Block
              title="Resonância Narrativa"
              subtitle="Memórias mais influentes na formação da identidade observada."
              height={620}
              tone="light"
            >
              <NarrativeResonancePanel items={runtime.resonance} isWide={isWide} />
            </Block>
          </div>

          <div style={{ gridColumn: isWide ? "span 5" : "span 1", minWidth: 0 }}>
            <Block
              title="Capítulos Fundamentais"
              subtitle="Capítulos com maior peso na organização da trajetória autobiográfica."
              height={620}
            >
              <FundamentalChaptersPanel items={runtime.chapters} />
            </Block>
          </div>

          <div style={{ gridColumn: "1 / -1", minWidth: 0 }}>
            <Block
              title="Síntese Cognitiva"
              subtitle="Leitura consolidada do perfil cognitivo vivo, sempre baseada em evidências e sem diagnóstico psicológico."
              height={390}
              tone="light"
            >
              <CognitiveSynthesisPanel text={runtime.synthesis} />
            </Block>
          </div>

          <div style={{ gridColumn: "1 / -1", minWidth: 0 }}>
            <Block
              title="Painel de Evidências"
              subtitle="Motores e origens que sustentam os padrões exibidos nesta experiência."
              height={420}
              tone="field"
            >
              <EvidencePanel items={runtime.evidence} isWide={isWide} />
            </Block>
          </div>
        </div>
      </div>
    </div>
  );
}
