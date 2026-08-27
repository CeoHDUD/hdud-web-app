// C:\HDUD_DATA\hdud-web-app\src\pages\chapters\components\ChaptersMoments.tsx

import React from "react";
import {
  EditorialEmptyState,
  EditorialPanel,
  EditorialSection,
} from "../../../components/hes";
import type { ChaptersPageUI } from "../styles";
import type { ApiChapterListItem } from "../types";
import { formatDateBRShort } from "../utils";

type Props = {
  ui: ChaptersPageUI;
  latestChapter: ApiChapterListItem | null;
  pulseLabel: string;
  destaque: ApiChapterListItem | null;
  revisitar: ApiChapterListItem | null;
  hoverId: number | null;
  setHoverId: React.Dispatch<React.SetStateAction<number | null>>;
  confirmIfDirty: (actionLabel: string) => boolean;
  onOpenChapter: (chapterId: number) => void;
};

function MomentCard({
  label,
  chapter,
  onOpen,
}: {
  label: string;
  chapter: ApiChapterListItem;
  onOpen: () => void;
}) {
  return (
    <EditorialPanel
      variant="soft"
      radius={20}
      padding={16}
      onClick={onOpen}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              color: "var(--hdud-muted)",
              fontSize: 11,
              fontWeight: 950,
              textTransform: "uppercase",
              letterSpacing: ".1em",
            }}
          >
            {label}
          </div>

          <div
            style={{
              marginTop: 7,
              color: "var(--hdud-text)",
              fontSize: 17,
              lineHeight: 1.2,
              fontWeight: 980,
              letterSpacing: "-0.03em",
            }}
          >
            {chapter.title?.trim() ? chapter.title : `Capítulo #${chapter.chapter_id}`}
          </div>
        </div>

        <div
          style={{
            color: "var(--hdud-muted)",
            fontSize: 12,
            fontWeight: 850,
            whiteSpace: "nowrap",
          }}
        >
          {formatDateBRShort(chapter.updated_at || chapter.created_at)}
        </div>
      </div>

      <div
        style={{
          marginTop: 10,
          color: "var(--hdud-muted)",
          fontSize: 13,
          lineHeight: 1.5,
          fontWeight: 760,
        }}
      >
        {chapter.description || "Abra e descreva a fase com 1–2 frases."}
      </div>
    </EditorialPanel>
  );
}

export default function ChaptersMoments({
  latestChapter,
  pulseLabel,
  destaque,
  revisitar,
  setHoverId,
  confirmIfDirty,
  onOpenChapter,
}: Props) {
  function open(label: string, chapter: ApiChapterListItem) {
    if (!confirmIfDirty(label)) return;
    onOpenChapter(chapter.chapter_id);
  }

  return (
    <EditorialSection
      title="Momento"
      subtitle={latestChapter ? `Pulso: ${pulseLabel}` : "Pulso: em silêncio"}
    >
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
        {destaque ? (
          <div
            onMouseEnter={() => setHoverId(destaque.chapter_id)}
            onMouseLeave={() => setHoverId((v) => (v === destaque.chapter_id ? null : v))}
          >
            <MomentCard
              label="Em destaque"
              chapter={destaque}
              onOpen={() => open("Abrir capítulo em destaque", destaque)}
            />
          </div>
        ) : (
          <EditorialEmptyState
            title="Seu mapa começa aqui."
            description="Crie o primeiro capítulo e dê estrutura às suas memórias."
          />
        )}

        {revisitar ? (
          <div
            onMouseEnter={() => setHoverId(revisitar.chapter_id)}
            onMouseLeave={() => setHoverId((v) => (v === revisitar.chapter_id ? null : v))}
          >
            <MomentCard
              label="Revisitar"
              chapter={revisitar}
              onOpen={() => open("Abrir capítulo para revisitar", revisitar)}
            />
          </div>
        ) : (
          <EditorialEmptyState
            title="Sem revisitas ainda."
            description="Quando você tiver mais capítulos, eu trarei um deles para amadurecimento editorial."
          />
        )}
      </div>
    </EditorialSection>
  );
}
