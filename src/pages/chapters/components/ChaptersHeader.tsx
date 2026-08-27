// C:\HDUD_DATA\hdud-web-app\src\pages\chapters\components\ChaptersHeader.tsx

import React from "react";
import {
  EditorialButton,
  EditorialHero,
  EditorialPanel,
  EditorialToolbar,
} from "../../../components/hes";
import type { ChaptersPageUI } from "../styles";
import type { SortKey, StatusFilter } from "../types";

type Props = {
  ui: ChaptersPageUI;
  mode: "list" | "edit";
  countLabel: string;
  microcopy: string;
  pulseLabel: string;
  showDiag: boolean;
  loading: boolean;
  saving: boolean;
  q: string;
  statusFilter: StatusFilter;
  sortKey: SortKey;
  onQChange: (v: string) => void;
  onStatusFilterChange: (v: StatusFilter) => void;
  onSortKeyChange: (v: SortKey) => void;
  onReloadList: () => void;
  onToggleDiag: () => void;
  onCreateChapter: () => void;
};

const inputStyle: React.CSSProperties = {
  minHeight: 44,
  border: "1px solid var(--hdud-border)",
  borderRadius: 14,
  padding: "10px 12px",
  background: "var(--hdud-tone-page-bg)",
  color: "var(--hdud-text)",
  fontSize: 13,
  fontWeight: 800,
  outline: "none",
};

export default function ChaptersHeader({
  mode,
  countLabel,
  microcopy,
  pulseLabel,
  showDiag,
  loading,
  saving,
  q,
  statusFilter,
  sortKey,
  onQChange,
  onStatusFilterChange,
  onSortKeyChange,
  onReloadList,
  onToggleDiag,
  onCreateChapter,
}: Props) {
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <EditorialHero
        eyebrow="Capítulos"
        title="Capítulos vivos"
        subtitle={
          <>
            Bom dia, Alexandre. <span style={{ opacity: 0.82 }}>{pulseLabel}</span>
          </>
        }
        metrics={[
          { label: "Contagem", value: countLabel },
          { label: "Estado", value: mode === "list" ? "Lista editorial" : "Edição editorial" },
        ]}
        actions={
          <EditorialToolbar align="right" style={{ width: "auto" }}>
            <EditorialButton
              variant="primary"
              onClick={onCreateChapter}
              disabled={loading || saving}
              title="Criar um novo capítulo"
            >
              + Criar capítulo
            </EditorialButton>

            <EditorialButton
              onClick={onReloadList}
              disabled={loading || saving}
            >
              {loading ? "Atualizando…" : "Atualizar"}
            </EditorialButton>

            <EditorialButton
              variant={showDiag ? "primary" : "secondary"}
              onClick={onToggleDiag}
              disabled={loading || saving}
            >
              Diagnóstico
            </EditorialButton>
          </EditorialToolbar>
        }
      />

      {mode === "list" ? (
        <EditorialPanel variant="soft" radius={20} padding={14}>
          <EditorialToolbar>
            <div
              style={{
                color: "var(--hdud-muted)",
                fontSize: 13,
                fontWeight: 820,
                lineHeight: 1.45,
                minWidth: 220,
                flex: "1 1 260px",
              }}
            >
              {microcopy}
            </div>

            <div
              style={{
                display: "flex",
                gap: 8,
                flexWrap: "wrap",
                justifyContent: "flex-end",
                alignItems: "center",
              }}
            >
              <input
                style={{ ...inputStyle, width: 280 }}
                placeholder="Buscar título, descrição ou #ID…"
                value={q}
                onChange={(e) => onQChange(e.target.value)}
              />

              <select
                style={inputStyle}
                value={statusFilter}
                onChange={(e) => onStatusFilterChange(e.target.value as StatusFilter)}
              >
                <option value="ALL">Status: Todos</option>
                <option value="DRAFT">Status: Rascunhos</option>
                <option value="PUBLIC">Status: Públicos</option>
              </select>

              <select
                style={inputStyle}
                value={sortKey}
                onChange={(e) => onSortKeyChange(e.target.value as SortKey)}
              >
                <option value="RECENT">Mais recentes</option>
                <option value="OLD">Mais antigos</option>
                <option value="TITLE">Título</option>
              </select>
            </div>
          </EditorialToolbar>
        </EditorialPanel>
      ) : null}
    </div>
  );
}
