// C:\HDUD_DATA\hdud-web-app\src\pages\chapters\components\ChaptersList.tsx

import React from "react";
import {
  EditorialButton,
  EditorialEmptyState,
  EditorialPanel,
  EditorialSection,
  EditorialTimelineLayout,
  type EditorialTimelineItem,
} from "../../../components/hes";
import type { ChaptersPageUI } from "../styles";
import type { ApiChapterListItem } from "../types";
import { formatDateBRShort } from "../utils";

type Props = {
  ui: ChaptersPageUI;
  items: ApiChapterListItem[];
  allItemsCount: number;
  openChapterId: number | null;
  selectedChapterId: number | null;
  hoverId: number | null;
  setHoverId: React.Dispatch<React.SetStateAction<number | null>>;
  confirmIfDirty: (actionLabel: string) => boolean;
  onOpenChapter: (chapterId: number) => void;
  onClearFilters: () => void;
};

function statusLabel(status?: string | null) {
  return String(status || "").toUpperCase() === "PUBLIC" ? "Público" : "Rascunho";
}

export default function ChaptersList({
  items,
  allItemsCount,
  openChapterId,
  selectedChapterId,
  setHoverId,
  confirmIfDirty,
  onOpenChapter,
  onClearFilters,
}: Props) {
  function handleOpenChapter(chapterId: number) {
    if (!confirmIfDirty(`Abrir capítulo #${chapterId}`)) return;
    onOpenChapter(chapterId);
  }

  const timelineItems: EditorialTimelineItem[] = items.map((chapter) => {
    const selected = (openChapterId ?? selectedChapterId) === chapter.chapter_id;
    const title = chapter.title?.trim() ? chapter.title : `Capítulo #${chapter.chapter_id}`;
    const description =
      chapter.description?.trim() ||
      "Sem descrição curta. Abra o capítulo para escrever o contexto desta fase.";

    return {
      id: chapter.chapter_id,
      title,
      subtitle: description,
      meta: `ID ${chapter.chapter_id} · ${statusLabel(chapter.status)} · ${formatDateBRShort(chapter.updated_at || chapter.created_at)}`,
      active: selected,
      marker: chapter.status === "PUBLIC" ? "P" : "R",
      onClick: () => handleOpenChapter(chapter.chapter_id),
    };
  });

  return (
    <EditorialSection
      title="Capítulos existentes"
      subtitle={
        items.length === allItemsCount
          ? `${allItemsCount} capítulo(s)`
          : `${items.length}/${allItemsCount} capítulo(s)`
      }
    >
      <EditorialPanel>
        {items.length === 0 ? (
          <EditorialEmptyState
            title={allItemsCount === 0 ? "Nenhum capítulo ainda." : "Nenhum capítulo encontrado."}
            description={
              allItemsCount === 0
                ? "Crie o primeiro capítulo para começar a organizar as suas memórias em fases da vida."
                : "A busca e os filtros atuais não retornaram capítulos. Ajuste os filtros para continuar."
            }
            actionLabel={allItemsCount > 0 ? "Limpar filtros" : undefined}
            onAction={allItemsCount > 0 ? onClearFilters : undefined}
          />
        ) : (
          <div
            onMouseLeave={() => setHoverId(null)}
            style={{ display: "grid", gap: 10 }}
          >
            <EditorialTimelineLayout items={timelineItems} />
          </div>
        )}
      </EditorialPanel>
    </EditorialSection>
  );
}
