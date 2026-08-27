// C:\HDUD_DATA\hdud-web-app\src\memories\MemoryList.tsx

import React from "react";
import { Link } from "react-router-dom";
import {
  EditorialEmptyState,
  EditorialPanel,
  EditorialTimelineLayout,
  type EditorialTimelineItem,
} from "../components/hes";

type Memory = {
  id: string;
  title?: string;
  created_at: string;
  version?: number;
};

type Props = {
  memories: Memory[];
};

function formatDate(value?: string | null) {
  if (!value) return "Sem data";
  try {
    return new Date(value).toLocaleString("pt-BR");
  } catch {
    return value;
  }
}

export default function MemoryList({ memories }: Props) {
  if (!memories.length) {
    return (
      <EditorialEmptyState
        title="Nenhuma memória encontrada."
        description="Quando o autor criar uma memória, ela aparecerá aqui como parte do acervo narrativo."
      />
    );
  }

  const items: EditorialTimelineItem[] = memories.map((memory) => ({
    id: memory.id,
    title: (
      <Link
        to={`/memories/${memory.id}`}
        style={{
          color: "inherit",
          textDecoration: "none",
        }}
      >
        {memory.title || "Sem título"}
      </Link>
    ),
    subtitle: memory.version ? `Versão ${memory.version}` : "Snapshot editorial",
    meta: formatDate(memory.created_at),
    marker: memory.version ? `v${memory.version}` : "M",
  }));

  return (
    <EditorialPanel>
      <EditorialTimelineLayout items={items} />
    </EditorialPanel>
  );
}
