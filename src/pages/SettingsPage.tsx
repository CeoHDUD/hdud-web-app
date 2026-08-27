// C:\HDUD_DATA\hdud-web-app\src\pages\SettingsPage.tsx

import React, { useMemo, type CSSProperties } from "react";
import { useHdudTheme, type HdudPalette } from "../theme/ThemeProvider";

import { IdentityPage } from "../components/identity";
type LegacyTheme = "light" | "dark";

type Props = {
  theme?: LegacyTheme;
  onThemeChange?: (next: LegacyTheme) => void;
};

type PaletteMeta = {
  tone: string;
  label: string;
  description: string;
  icon: string;
};

function paletteToLegacyTheme(p: HdudPalette): LegacyTheme {
  return p === "noturno" ? "dark" : "light";
}

function getPaletteMeta(id: HdudPalette, fallbackLabel: string, fallbackDescription: string): PaletteMeta {
  if (id === "origem") {
    return {
      tone: "Origem",
      label: "Origem",
      icon: "✦",
      description: "A atmosfera oficial da HDUD. Onde cada memória encontra seu primeiro capítulo.",
    };
  }

  if (id === "jardim-vivo") {
    return {
      tone: "Orgânico",
      label: "Jardim Vivo",
      icon: "🌿",
      description: "Humano, orgânico, calor inteligente. Memórias que florescem com presença.",
    };
  }

  if (id === "editorial") {
    return {
      tone: "Legado",
      label: "Editorial",
      icon: "📖",
      description: "Livro, manuscrito e leitura longa premium. A mesa de escrita da HDUD.",
    };
  }

  if (id === "aurora") {
    return {
      tone: "Sensível",
      label: "Aurora",
      icon: "🌅",
      description: "Criativo, sensível e narrativo. A luz emocional da jornada do autor.",
    };
  }

  if (id === "terra") {
    return {
      tone: "Ancestral",
      label: "Terra",
      icon: "🌍",
      description: "Raiz, cultura e ancestralidade. A força da origem que permanece.",
    };
  }

  if (id === "noturno") {
    return {
      tone: "Profundo",
      label: "Noturno",
      icon: "🌌",
      description: "Profundo, intelectual e contemplativo. Uma biblioteca viva em azul profundo.",
    };
  }

  return {
    tone: "HDUD",
    label: fallbackLabel,
    icon: "✦",
    description: fallbackDescription,
  };
}

const pageShellStyle: CSSProperties = {
  width: "100%",
  maxWidth: 1180,
  margin: "0 auto",
  padding: "10px 0 30px",
  boxSizing: "border-box",
  position: "relative",
};

const pageAtmosphereStyle: CSSProperties = {
  position: "absolute",
  inset: 0,
  pointerEvents: "none",
  overflow: "hidden",
  borderRadius: 32,
};

const heroStyle: CSSProperties = {
  position: "relative",
  overflow: "hidden",
  padding: 22,
  borderRadius: 28,
  border: "1px solid color-mix(in srgb, var(--hdud-border) 82%, transparent)",
  background:
    "radial-gradient(920px 420px at 8% 0%, color-mix(in srgb, var(--hdud-accent-bg) 78%, transparent) 0%, transparent 58%), radial-gradient(720px 320px at 100% 0%, color-mix(in srgb, var(--hdud-warn-bg) 68%, transparent) 0%, transparent 62%), linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 94%, transparent), color-mix(in srgb, var(--hdud-surface-2) 96%, transparent))",
  boxShadow: "0 24px 80px color-mix(in srgb, var(--hdud-shadow-2) 32%, transparent)",
  backdropFilter: "blur(10px)",
};

const heroGlowStyle: CSSProperties = {
  position: "absolute",
  inset: 0,
  pointerEvents: "none",
  background:
    "radial-gradient(600px 260px at 15% 10%, color-mix(in srgb, var(--hdud-accent-border) 16%, transparent) 0%, transparent 72%), radial-gradient(520px 240px at 88% 8%, color-mix(in srgb, var(--hdud-warn-border) 14%, transparent) 0%, transparent 76%)",
  opacity: 0.9,
};

const eyebrowStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  width: "fit-content",
  padding: "7px 11px",
  borderRadius: 999,
  border: "1px solid var(--hdud-accent-border)",
  background: "color-mix(in srgb, var(--hdud-accent-bg) 88%, transparent)",
  fontSize: 12,
  fontWeight: 950,
  letterSpacing: "0.02em",
  boxShadow: "0 10px 30px color-mix(in srgb, var(--hdud-accent-bg) 32%, transparent)",
};

const sectionCardStyle: CSSProperties = {
  position: "relative",
  overflow: "hidden",
  borderRadius: 26,
  border: "1px solid color-mix(in srgb, var(--hdud-border) 82%, transparent)",
  background:
    "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 96%, transparent), color-mix(in srgb, var(--hdud-surface-2) 98%, transparent))",
  boxShadow: "0 22px 60px color-mix(in srgb, var(--hdud-shadow-2) 22%, transparent)",
  padding: 16,
  backdropFilter: "blur(8px)",
};

const compactPanelStyle: CSSProperties = {
  position: "relative",
  overflow: "hidden",
  borderRadius: 18,
  border: "1px solid color-mix(in srgb, var(--hdud-border) 84%, transparent)",
  background:
    "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface-2) 92%, transparent), color-mix(in srgb, var(--hdud-surface) 88%, transparent))",
  padding: 12,
  transition: "all 180ms ease",
};

const mutedTextStyle: CSSProperties = {
  color: "var(--hdud-muted)",
  fontSize: 13,
  lineHeight: 1.45,
};

export default function SettingsPage({ theme, onThemeChange }: Props) {
  const { palette, setPalette, palettes } = useHdudTheme();

  const effectivePalette = palette;

  const effectiveLegacyTheme: LegacyTheme = useMemo(() => {
    if (theme === "dark" || theme === "light") return theme;
    return paletteToLegacyTheme(effectivePalette);
  }, [theme, effectivePalette]);

  const activePaletteLabel = useMemo(() => {
    const selected = palettes.find((p) => p.id === effectivePalette);
    if (!selected) return effectivePalette;
    return getPaletteMeta(selected.id, selected.label, selected.description).label;
  }, [palettes, effectivePalette]);

  const handlePaletteChange = (next: HdudPalette) => {
    setPalette(next);

    if (onThemeChange) {
      onThemeChange(paletteToLegacyTheme(next));
    }
  };

  const handleLegacyToggle = () => {
    const nextLegacy: LegacyTheme = effectiveLegacyTheme === "dark" ? "light" : "dark";
    const nextPalette: HdudPalette = nextLegacy === "dark" ? "noturno" : "origem";
    handlePaletteChange(nextPalette);
  };

  const isDarkActive = paletteToLegacyTheme(effectivePalette) === "dark";

  const orderedPalettes = useMemo(() => {
    const order: HdudPalette[] = ["origem", "jardim-vivo", "editorial", "aurora", "terra", "noturno"];
    return [...palettes].sort((a, b) => {
      const ai = order.indexOf(a.id);
      const bi = order.indexOf(b.id);

      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });
  }, [palettes]);

  return (
    <IdentityPage style={pageShellStyle}>
      <div style={pageAtmosphereStyle}>
        <div
          style={{
            position: "absolute",
            top: -120,
            left: -140,
            width: 480,
            height: 480,
            borderRadius: 999,
            background: "color-mix(in srgb, var(--hdud-accent-bg) 42%, transparent)",
            filter: "blur(120px)",
            opacity: 0.7,
          }}
        />

        <div
          style={{
            position: "absolute",
            right: -160,
            top: -120,
            width: 420,
            height: 420,
            borderRadius: 999,
            background: "color-mix(in srgb, var(--hdud-warn-bg) 30%, transparent)",
            filter: "blur(120px)",
            opacity: 0.6,
          }}
        />
      </div>

      <div style={{ position: "relative", zIndex: 1, display: "grid", gap: 16 }}>
        <header style={heroStyle}>
          <div style={heroGlowStyle} />

          <div style={{ position: "relative", zIndex: 1, display: "grid", gap: 14 }}>
            <div style={eyebrowStyle}>
              <span aria-hidden="true">✦</span>
              Centro de identidade
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) auto",
                gap: 16,
                alignItems: "end",
              }}
            >
              <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
                <h1
                  style={{
                    margin: 0,
                    fontSize: "clamp(28px, 3vw, 40px)",
                    lineHeight: 0.98,
                    letterSpacing: "-0.05em",
                    fontWeight: 980,
                    textShadow: "0 12px 40px color-mix(in srgb, var(--hdud-text) 14%, transparent)",
                  }}
                >
                  Configurações Narrativas
                </h1>

                <p
                  className="hdud-subtitle"
                  style={{
                    margin: 0,
                    maxWidth: 720,
                    fontSize: 14,
                    lineHeight: 1.6,
                    fontWeight: 650,
                  }}
                >
                  Ajuste a atmosfera visual, a presença editorial e a forma como sua experiência ganha vida dentro da
                  HDUD.
                </p>
              </div>

              <div
                style={{
                  display: "grid",
                  gap: 8,
                  justifyItems: "end",
                  minWidth: 170,
                }}
              >
                <span style={{ ...mutedTextStyle, fontSize: 12, fontWeight: 850 }}>Atmosfera ativa</span>

                <strong
                  style={{
                    fontSize: 20,
                    letterSpacing: "-0.03em",
                    textShadow: "0 10px 30px color-mix(in srgb, var(--hdud-accent-bg) 24%, transparent)",
                  }}
                >
                  {activePaletteLabel}
                </strong>

                <div aria-hidden="true" style={{ display: "flex", gap: 7, alignItems: "center" }}>
                  <span
                    style={{
                      width: 13,
                      height: 13,
                      borderRadius: 999,
                      background: "var(--hdud-bg)",
                      border: "1px solid var(--hdud-border)",
                    }}
                  />
                  <span
                    style={{
                      width: 13,
                      height: 13,
                      borderRadius: 999,
                      background: "var(--hdud-surface-2)",
                      border: "1px solid var(--hdud-border)",
                    }}
                  />
                  <span
                    style={{
                      width: 13,
                      height: 13,
                      borderRadius: 999,
                      background: "var(--hdud-primary-bg)",
                    }}
                  />
                  <span
                    style={{
                      width: 13,
                      height: 13,
                      borderRadius: 999,
                      background: "var(--hdud-accent-bg)",
                      border: "1px solid var(--hdud-accent-border)",
                      boxShadow: "0 0 18px color-mix(in srgb, var(--hdud-accent-border) 22%, transparent)",
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </header>

        <main
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1.55fr) minmax(300px, 0.85fr)",
            gap: 16,
            alignItems: "start",
          }}
        >
          <section style={sectionCardStyle}>
            <div
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                background:
                  "radial-gradient(700px 220px at 0% 0%, color-mix(in srgb, var(--hdud-accent-bg) 14%, transparent) 0%, transparent 72%)",
                opacity: 0.9,
              }}
            />

            <div style={{ position: "relative", zIndex: 1 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 14,
                  alignItems: "flex-start",
                  marginBottom: 14,
                }}
              >
                <div style={{ display: "grid", gap: 5 }}>
                  <h2 style={{ margin: 0, fontSize: 18, letterSpacing: "-0.02em" }}>Atmosferas visuais</h2>

                  <p className="hdud-subtitle" style={{ margin: 0, fontSize: 13 }}>
                    Escolha a identidade sensorial da sua jornada.
                  </p>
                </div>

                <span
                  style={{
                    flex: "0 0 auto",
                    padding: "6px 11px",
                    borderRadius: 999,
                    border: "1px solid var(--hdud-border)",
                    background: "color-mix(in srgb, var(--hdud-surface-2) 92%, transparent)",
                    fontSize: 12,
                    fontWeight: 900,
                    backdropFilter: "blur(8px)",
                  }}
                >
                  {palettes.length} atmosferas
                </span>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                  gap: 12,
                }}
              >
                {orderedPalettes.map((p) => {
                  const active = p.id === effectivePalette;
                  const meta = getPaletteMeta(p.id, p.label, p.description);

                  return (
                    <button
                      key={p.id}
                      type="button"
                      className="hdud-btn"
                      onClick={() => handlePaletteChange(p.id)}
                      aria-pressed={active}
                      style={{
                        textAlign: "left",
                        display: "grid",
                        gap: 10,
                        minHeight: 132,
                        padding: 15,
                        borderRadius: 22,
                        border: active
                          ? "1px solid var(--hdud-accent-border)"
                          : "1px solid color-mix(in srgb, var(--hdud-border) 82%, transparent)",
                        background: active
                          ? "linear-gradient(180deg, color-mix(in srgb, var(--hdud-accent-bg) 82%, transparent), color-mix(in srgb, var(--hdud-surface) 94%, transparent))"
                          : "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 92%, transparent), color-mix(in srgb, var(--hdud-surface-2) 96%, transparent))",
                        boxShadow: active
                          ? "0 24px 60px color-mix(in srgb, var(--hdud-accent-bg) 18%, transparent)"
                          : "0 12px 28px color-mix(in srgb, var(--hdud-shadow-1) 14%, transparent)",
                        transform: active ? "translateY(-2px)" : "translateY(0px)",
                        transition:
                          "transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease, background 180ms ease",
                        backdropFilter: "blur(10px)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                        <div style={{ display: "grid", gap: 5 }}>
                          <span style={{ fontSize: 12, color: "var(--hdud-muted)", fontWeight: 900 }}>
                            {meta.tone}
                          </span>

                          <strong
                            style={{
                              fontSize: 16,
                              letterSpacing: "-0.025em",
                            }}
                          >
                            {meta.label}
                          </strong>
                        </div>

                        {active ? (
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 950,
                              padding: "5px 8px",
                              borderRadius: 999,
                              border: "1px solid var(--hdud-accent-border)",
                              background: "color-mix(in srgb, var(--hdud-surface) 94%, transparent)",
                              boxShadow:
                                "0 10px 30px color-mix(in srgb, var(--hdud-accent-bg) 16%, transparent)",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {p.id === "origem" ? "Atmosfera oficial" : "Em uso"}
                          </span>
                        ) : null}
                      </div>

                      <span style={{ ...mutedTextStyle, fontSize: 12.5 }}>{meta.description}</span>

                      <div
                        aria-hidden="true"
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1.2fr 0.8fr 0.8fr 0.8fr",
                          gap: 6,
                          marginTop: "auto",
                        }}
                      >
                        <span
                          style={{
                            height: 8,
                            borderRadius: 999,
                            background: "var(--hdud-bg)",
                            border: "1px solid var(--hdud-border)",
                          }}
                        />

                        <span
                          style={{
                            height: 8,
                            borderRadius: 999,
                            background: "var(--hdud-surface)",
                            border: "1px solid var(--hdud-border)",
                          }}
                        />

                        <span
                          style={{
                            height: 8,
                            borderRadius: 999,
                            background: "var(--hdud-primary-bg)",
                          }}
                        />

                        <span
                          style={{
                            height: 8,
                            borderRadius: 999,
                            background: "var(--hdud-accent-bg)",
                            border: "1px solid var(--hdud-accent-border)",
                            boxShadow:
                              "0 0 14px color-mix(in srgb, var(--hdud-accent-border) 20%, transparent)",
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <aside style={{ display: "grid", gap: 16 }}>
            <section style={sectionCardStyle}>
              <div style={{ display: "grid", gap: 12 }}>
                <div style={{ display: "grid", gap: 5 }}>
                  <h2 style={{ margin: 0, fontSize: 17, letterSpacing: "-0.02em" }}>Modo de leitura</h2>

                  <p className="hdud-subtitle" style={{ margin: 0, fontSize: 13 }}>
                    Atalho compatível para alternar entre claro e noturno.
                  </p>
                </div>

                <div style={compactPanelStyle}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                    <div style={{ display: "grid", gap: 4 }}>
                      <strong style={{ fontSize: 14 }}>
                        {isDarkActive ? "Noturno ativo" : "Modo claro ativo"}
                      </strong>

                      <span style={mutedTextStyle}>
                        {isDarkActive
                          ? "Profundo, silencioso e imersivo."
                          : "Leve, aberto e editorial."}

                        {theme ? (
                          <span style={{ opacity: 0.75 }}> Compat App: {effectiveLegacyTheme}</span>
                        ) : null}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="hdud-btn"
                      onClick={handleLegacyToggle}
                      aria-label="Alternar modo escuro"
                      style={{
                        flex: "0 0 auto",
                        boxShadow:
                          "0 12px 30px color-mix(in srgb, var(--hdud-accent-bg) 10%, transparent)",
                      }}
                    >
                      {isDarkActive ? "Usar claro" : "Usar noturno"}
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <section style={sectionCardStyle}>
              <div style={{ display: "grid", gap: 10 }}>
                <div style={{ display: "grid", gap: 5 }}>
                  <h2 style={{ margin: 0, fontSize: 17, letterSpacing: "-0.02em" }}>
                    Preferências narrativas
                  </h2>

                  <p className="hdud-subtitle" style={{ margin: 0, fontSize: 13 }}>
                    Espaços reservados para a próxima camada premium.
                  </p>
                </div>

                {[
                  ["Perfil", "Ajustes finos da presença pública."],
                  ["Privacidade", "Controle de visibilidade e segurança."],
                  ["Notificações", "Sinais importantes sem ruído."],
                  ["Voz & memória", "Preferências do acervo narrativo."],
                ].map(([title, desc]) => (
                  <div
                    key={title}
                    style={{
                      ...compactPanelStyle,
                      background:
                        "linear-gradient(180deg, color-mix(in srgb, var(--hdud-surface) 92%, transparent), color-mix(in srgb, var(--hdud-surface-2) 96%, transparent))",
                      boxShadow:
                        "0 12px 28px color-mix(in srgb, var(--hdud-shadow-1) 10%, transparent)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                      <div style={{ display: "grid", gap: 3 }}>
                        <strong style={{ fontSize: 13.5 }}>{title}</strong>

                        <span style={{ ...mutedTextStyle, fontSize: 12.5 }}>{desc}</span>
                      </div>

                      <span
                        style={{
                          flex: "0 0 auto",
                          padding: "4px 8px",
                          borderRadius: 999,
                          border: "1px solid var(--hdud-border)",
                          background: "color-mix(in srgb, var(--hdud-surface) 94%, transparent)",
                          color: "var(--hdud-muted)",
                          fontSize: 11,
                          fontWeight: 900,
                        }}
                      >
                        Em breve
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </main>
      </div>
    </IdentityPage>
  );
}