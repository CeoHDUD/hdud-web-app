// C:\HDUD_DATA\hdud-web-app\src\components\story-editorial\StoryEditorialSidebar.tsx

import type { CSSProperties } from "react";
import type { StoryDiffRow } from "./StoryEditorialDiffModal";

type StoryVersion = {
  story_version_id: number;
  story_id: number;
  version_number: number;
  title?: string;
  subtitle?: string | null;
  content?: string;
  diff?: StoryDiffRow[];
  change_summary?: string | null;
  source_type?: string;
  rollback_from_version_id?: number | null;
  created_at?: string | null;
};

export type StoryEditorialSidebarProps = {
  wordCount?: number;
  memoryCount?: number;
  timelineCount?: number;
  generatedAt?: string | null;
  sourcePolicy?: string | null;
  notes?: string[];
  persistedStoryId?: number | null;
  versions?: StoryVersion[];
  versioning?: boolean;
  rollingBack?: boolean;
  onOpenDiff?: () => void;
  onRollback?: () => void;
  onFocusTimeline?: () => void;
  onCreateVersion?: () => void;
  onOpenVersionDiff?: (version: StoryVersion) => void;
  onRollbackVersion?: (version: StoryVersion) => void;
};

const card: CSSProperties = {
  borderRadius: 22,
  border: "1px solid rgba(15,23,42,0.055)",
  background: "rgba(255,255,255,0.56)",
  boxShadow: "0 8px 20px rgba(15,23,42,0.032)",
  overflow: "hidden",
  backdropFilter: "blur(18px)",
};

const btn: CSSProperties = {
  width: "100%",
  border: "1px solid rgba(15,23,42,0.08)",
  borderRadius: 14,
  background: "rgba(248,250,252,0.72)",
  padding: "10px 12px",
  color: "#0f172a",
  cursor: "pointer",
  textAlign: "left",
  fontWeight: 850,
  fontSize: 13,
};

const disabledBtn: CSSProperties = {
  ...btn,
  opacity: 0.54,
  cursor: "not-allowed",
};

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div
      style={{
        border: "1px solid rgba(15,23,42,0.075)",
        borderRadius: 15,
        padding: 12,
        background: "rgba(248,250,252,0.46)",
      }}
    >
      <div style={{ color: "#64748b", fontSize: 10, fontWeight: 900, textTransform: "uppercase", letterSpacing: ".12em" }}>
        {label}
      </div>
      <div style={{ marginTop: 6, color: "#0f172a", fontSize: 18, fontWeight: 900 }}>{value}</div>
    </div>
  );
}

function formatVersionDate(value?: string | null): string {
  if (!value) return "Agora";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Agora";
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(date);
}

function sourceLabel(source?: string): string {
  const s = String(source || "AUTHOR_REVISION").toUpperCase();
  if (s === "INITIAL_APPROVAL") return "Aprovação inicial";
  if (s === "ROLLBACK") return "Rollback";
  return "Revisão do autor";
}

export default function StoryEditorialSidebar(props: StoryEditorialSidebarProps) {
  const notes = Array.isArray(props.notes) ? props.notes : [];
  const versions = Array.isArray(props.versions) ? props.versions : [];
  const hasPersistedStory = Boolean(props.persistedStoryId);

  return (
    <aside style={{ display: "grid", gap: 12, alignContent: "start" }}>
      <section style={card}>
        <div style={{ padding: 16, borderBottom: "1px solid rgba(15,23,42,0.055)" }}>
          <div style={{ color: "#0f172a", fontWeight: 900, fontSize: 14 }}>Runtime editorial</div>
          <div style={{ marginTop: 5, color: "#64748b", fontSize: 12, lineHeight: 1.55, fontWeight: 620 }}>
            A IA organiza. O autor aprova. Depois da aprovação, cada revisão vira versão persistida.
          </div>
        </div>

        <div style={{ padding: 16, display: "grid", gap: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Metric label="Palavras" value={props.wordCount || 0} />
            <Metric label="Memórias" value={props.memoryCount || 0} />
          </div>
          <Metric label="Timeline" value={props.timelineCount || 0} />

          <button type="button" style={btn} onClick={props.onOpenDiff}>
            Comparar revisão / geração →
          </button>
          <button type="button" style={btn} onClick={props.onRollback}>
            Voltar para geração original →
          </button>
          <button type="button" style={btn} onClick={props.onFocusTimeline}>
            Ver timeline editorial →
          </button>
        </div>
      </section>

      <section style={card}>
        <div style={{ padding: 16, borderBottom: "1px solid rgba(15,23,42,0.055)" }}>
          <div style={{ color: "#0f172a", fontWeight: 900, fontSize: 14 }}>Histórico editorial</div>
          <p style={{ margin: "7px 0 0", color: "#64748b", fontSize: 12, lineHeight: 1.6, fontWeight: 620 }}>
            Versões persistidas da História Viva. Rollback cria uma nova versão, sem apagar o passado.
          </p>
        </div>

        <div style={{ padding: 16, display: "grid", gap: 12 }}>
          <button
            type="button"
            style={hasPersistedStory ? btn : disabledBtn}
            disabled={!hasPersistedStory || props.versioning || props.rollingBack}
            onClick={props.onCreateVersion}
          >
            {props.versioning ? "Salvando versão..." : hasPersistedStory ? "Salvar nova versão editorial →" : "Aprove a História para versionar"}
          </button>

          {versions.length ? (
            <div style={{ display: "grid", gap: 10 }}>
              {versions.map((version) => (
                <article
                  key={version.story_version_id}
                  style={{
                    border: "1px solid rgba(15,23,42,0.075)",
                    borderRadius: 15,
                    background: "rgba(248,250,252,0.46)",
                    padding: 12,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
                    <strong style={{ color: "#0f172a", fontSize: 13 }}>Versão {version.version_number}</strong>
                    <span style={{ color: "#94a3b8", fontSize: 11, fontWeight: 820 }}>{sourceLabel(version.source_type)}</span>
                  </div>
                  <p style={{ margin: "7px 0 0", color: "#64748b", fontSize: 12, lineHeight: 1.55, fontWeight: 650 }}>
                    {version.change_summary || "Registro editorial versionado."}
                  </p>
                  <div style={{ marginTop: 8, color: "#94a3b8", fontSize: 11, fontWeight: 850 }}>
                    {formatVersionDate(version.created_at)}
                  </div>

                  <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => props.onOpenVersionDiff?.(version)}
                      style={{
                        border: "1px solid rgba(15,23,42,0.10)",
                        background: "#fff",
                        borderRadius: 12,
                        padding: "7px 9px",
                        cursor: "pointer",
                        fontWeight: 850,
                        fontSize: 11,
                      }}
                    >
                      Diff
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onRollbackVersion?.(version)}
                      disabled={props.rollingBack}
                      style={{
                        border: "1px solid rgba(15,23,42,0.10)",
                        background: "#fff",
                        borderRadius: 12,
                        padding: "7px 9px",
                        cursor: props.rollingBack ? "not-allowed" : "pointer",
                        fontWeight: 850,
                        fontSize: 11,
                        opacity: props.rollingBack ? 0.55 : 1,
                      }}
                    >
                      Rollback
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p style={{ margin: 0, color: "#64748b", fontSize: 12, lineHeight: 1.65, fontWeight: 620 }}>
              O histórico aparecerá aqui após a primeira aprovação da História.
            </p>
          )}
        </div>
      </section>

      <section style={card}>
        <div style={{ padding: 16 }}>
          <div style={{ color: "#0f172a", fontWeight: 900, fontSize: 14 }}>Política editorial</div>
          <p style={{ margin: "8px 0 0", color: "#64748b", fontSize: 12, lineHeight: 1.65, fontWeight: 620 }}>
            {props.sourcePolicy || "História não é resumo. História é narrativa contínua construída a partir das memórias."}
          </p>

          {props.generatedAt ? (
            <p style={{ margin: "12px 0 0", color: "#94a3b8", fontSize: 12, fontWeight: 800 }}>
              Gerada em {props.generatedAt}
            </p>
          ) : null}

          {notes.length ? (
            <ul style={{ margin: "14px 0 0", paddingLeft: 18, color: "#64748b", fontSize: 13, lineHeight: 1.6 }}>
              {notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>
    </aside>
  );
}
