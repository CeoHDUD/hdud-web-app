// C:\HDUD_DATA\hdud-web-app\src\components\memory-editorial\MemoryEditorialHero.tsx

import type { CSSProperties, ReactNode } from "react";

export type MemoryEditorialHeroProps = {
  title?: string | null;
  subtitle?: string | null;
  statusLabel?: string;
  statusTone?: "draft" | "published" | "neutral";
  lifePhaseLabel?: string | null;
  versionNumber?: number | null;
  publishedAtLabel?: string | null;
  createdAtLabel?: string | null;
  canEdit?: boolean;
  isEditing?: boolean;
  isPublished?: boolean;
  imageSrc?: string;
  imageOriginalSrc?: string;
  onBack?: () => void;
  onEdit?: () => void;
  onCancelEdit?: () => void;
  onSave?: () => void;
  onPublish?: () => void;
  onUnpublish?: () => void;
  onOpenImage?: () => void;
  saving?: boolean;
  publishing?: boolean;
  unpublishing?: boolean;
  canPublish?: boolean;
  canUnpublish?: boolean;
  actionsSlot?: ReactNode;
};

const shell: CSSProperties = {
  position: "relative",
  overflow: "hidden",
  borderRadius: 28,
  border: "1px solid rgba(15,23,42,0.085)",
  background:
    "radial-gradient(circle at 12% 0%, rgba(15,23,42,0.08), transparent 36%), radial-gradient(circle at 96% 8%, rgba(148,163,184,0.14), transparent 28%), linear-gradient(135deg, rgba(248,250,252,0.92), rgba(255,255,255,0.88))",
  boxShadow: "0 34px 110px rgba(15,23,42,0.105)",
};

const inner: CSSProperties = {
  position: "relative",
  zIndex: 1,
  display: "grid",
  gridTemplateColumns: "1.12fr 0.88fr",
  gap: 24,
  padding: "clamp(20px, 2.4vw, 32px)",
};

const badge: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  width: "fit-content",
  borderRadius: 999,
  padding: "8px 12px",
  border: "1px solid rgba(15,23,42,0.095)",
  background: "rgba(255,255,255,0.62)",
  color: "#334155",
  fontSize: 11,
  fontWeight: 900,
  letterSpacing: ".02em",
  backdropFilter: "blur(14px)",
  boxShadow: "0 10px 28px rgba(15,23,42,0.035)",
};

const ghostBtn: CSSProperties = {
  border: "1px solid rgba(15,23,42,0.12)",
  borderRadius: 14,
  padding: "11px 14px",
  background: "rgba(255,255,255,0.70)",
  color: "#0f172a",
  cursor: "pointer",
  fontWeight: 900,
  fontSize: 13,
  backdropFilter: "blur(14px)",
};

const primaryBtn: CSSProperties = {
  ...ghostBtn,
  border: "1px solid rgba(15,23,42,0.92)",
  background: "#0f172a",
  color: "#ffffff",
};

const dangerBtn: CSSProperties = {
  ...ghostBtn,
  border: "1px solid rgba(185,28,28,0.20)",
  background: "rgba(254,242,242,0.88)",
  color: "#991b1b",
};

function statusStyle(tone?: MemoryEditorialHeroProps["statusTone"]): CSSProperties {
  if (tone === "published") {
    return {
      ...badge,
      border: "1px solid rgba(22,101,52,0.18)",
      background: "rgba(240,253,244,0.80)",
      color: "#166534",
    };
  }

  if (tone === "draft") {
    return {
      ...badge,
      border: "1px solid rgba(180,83,9,0.18)",
      background: "rgba(255,251,235,0.82)",
      color: "#92400e",
    };
  }

  return badge;
}

export default function MemoryEditorialHero(props: MemoryEditorialHeroProps) {
  const title = String(props.title || "").trim() || "Memória sem título";
  const subtitle =
    String(props.subtitle || "").trim() ||
    "Um fragmento autobiográfico em construção. O autor ainda está encontrando a forma certa de contar.";

  return (
    <section style={shell}>
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(90deg, rgba(255,255,255,0.00), rgba(255,255,255,0.44)), radial-gradient(circle at 86% 6%, rgba(255,255,255,0.40), transparent 34%)",
        }}
      />

      <div style={inner} className="hdud-memory-editorial-hero-grid">
        <div
          style={{
            display: "grid",
            alignContent: "space-between",
            gap: 36,
            minHeight: 540,
          }}
        >
          <div style={{ display: "grid", gap: 26 }}>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <button type="button" onClick={props.onBack} style={ghostBtn}>
                ← Voltar
              </button>

              <span style={statusStyle(props.statusTone)}>
                {props.statusLabel || (props.isPublished ? "Publicada" : "Rascunho")}
              </span>

              {props.lifePhaseLabel ? <span style={badge}>{props.lifePhaseLabel}</span> : null}

              {props.versionNumber ? <span style={badge}>v{props.versionNumber}</span> : null}
            </div>

            <div style={{ maxWidth: 1080, paddingTop: 28 }}>
              <div
                style={{
                  marginBottom: 16,
                  color: "#64748b",
                  fontSize: 11,
                  fontWeight: 950,
                  textTransform: "uppercase",
                  letterSpacing: ".18em",
                }}
              >
                Oficina autobiográfica
              </div>

              <h1
                style={{
                  margin: 0,
                  color: "#0f172a",
                  fontFamily:
                    'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif',
                  fontSize: "clamp(68px, 8vw, 132px)",
                  lineHeight: 0.84,
                  letterSpacing: "-0.072em",
                  fontWeight: 720,
                  textWrap: "balance",
                  maxWidth: 1040,
                }}
              >
                {title}
              </h1>

              <p
                style={{
                  margin: "28px 0 0",
                  maxWidth: 840,
                  color: "#475569",
                  fontSize: 21,
                  lineHeight: 1.92,
                  fontWeight: 520,
                }}
              >
                {subtitle}
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            {props.canEdit && !props.isEditing ? (
              <button type="button" onClick={props.onEdit} style={ghostBtn}>
                Editar memória
              </button>
            ) : null}

            {props.canEdit && props.isEditing ? (
              <>
                <button type="button" onClick={props.onSave} disabled={props.saving} style={primaryBtn}>
                  {props.saving ? "Salvando..." : "Salvar versão"}
                </button>
                <button type="button" onClick={props.onCancelEdit} disabled={props.saving} style={ghostBtn}>
                  Cancelar
                </button>
              </>
            ) : null}

            {props.canPublish ? (
              <button type="button" onClick={props.onPublish} disabled={props.publishing} style={primaryBtn}>
                {props.publishing ? "Publicando..." : "Publicar"}
              </button>
            ) : null}

            {props.canUnpublish ? (
              <button type="button" onClick={props.onUnpublish} disabled={props.unpublishing} style={dangerBtn}>
                {props.unpublishing ? "Despublicando..." : "Despublicar"}
              </button>
            ) : null}

            {props.actionsSlot}
          </div>
        </div>

        <div
          style={{
            position: "relative",
            minHeight: 540,
            borderRadius: 30,
            border: "1px solid rgba(15,23,42,0.08)",
            background:
              "linear-gradient(135deg, rgba(255,255,255,0.96), rgba(248,250,252,0.92))",
            overflow: "hidden",
            boxShadow:
              "0 28px 76px rgba(15,23,42,0.10), inset 0 1px 0 rgba(255,255,255,0.72)",
            display: "grid",
            placeItems: "center",
            transform: "translateZ(0)",
          }}
        >
          {props.imageSrc ? (
            <button
              type="button"
              onClick={props.onOpenImage}
              style={{
                position: "relative",
                width: "100%",
                height: "100%",
                border: 0,
                padding: 0,
                cursor: props.onOpenImage ? "zoom-in" : "default",
                background:
                  "linear-gradient(135deg, rgba(255,255,255,0.96), rgba(248,250,252,0.92))",
                overflow: "hidden",
              }}
              aria-label="Abrir imagem da memória"
            >
              <img
                src={props.imageSrc}
                alt=""
                style={{
                  width: "100%",
                  height: "100%",
                  display: "block",
                  objectFit: "contain",
                  objectPosition: "center center",
                  filter: "contrast(1.02) saturate(1.02)",
                  background: "#ffffff",
                }}
              />
              <div
                aria-hidden
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    "linear-gradient(180deg, rgba(15,23,42,0.015) 0%, rgba(15,23,42,0.055) 100%)",
                  pointerEvents: "none",
                }}
              />
            </button>
          ) : (
            <div style={{ padding: 32, textAlign: "center", color: "#64748b" }}>
              <div style={{ fontSize: 38, marginBottom: 12 }}>✦</div>
              <strong style={{ color: "#334155" }}>Sem imagem editorial</strong>
              <div style={{ marginTop: 8, fontSize: 13, lineHeight: 1.5 }}>
                A memória pode existir só em texto. A imagem é presença, não obrigação.
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @media (max-width: 980px) {
          .hdud-memory-editorial-hero-grid {
            grid-template-columns: 1fr !important;
            padding: 20px !important;
          }
        }
      `}</style>
    </section>
  );
}
