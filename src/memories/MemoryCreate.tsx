// C:\HDUD_DATA\hdud-web-app\src\memories\MemoryCreate.tsx

import { useState } from "react";
import { authorsApi } from "../sdk/hdud";
import {
  EditorialButton,
  EditorialCanvas,
  EditorialPanel,
  EditorialToolbar,
} from "../components/hes";

export default function MemoryCreate({
  authorId,
  onCreated,
}: {
  authorId: number;
  onCreated: () => void;
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setLoading(true);
    setError(null);

    try {
      const token =
        localStorage.getItem("access_token") ||
        localStorage.getItem("hdud_access_token") ||
        localStorage.getItem("HDUD_TOKEN") ||
        localStorage.getItem("token");

      if (!token) throw new Error("Token não encontrado. Faça login novamente.");

      const aId = Number(authorId);
      if (!aId || Number.isNaN(aId)) {
        throw new Error("authorId inválido (resolução falhou).");
      }

      const api = authorsApi(token);

      await api.authorsAuthorIdMemoriesPost({
        authorId: aId,
        memoryCreateRequest: { title, content },
      });

      setTitle("");
      setContent("");
      onCreated();
    } catch (e: any) {
      try {
        const status = e?.response?.status;
        const text = e?.response ? await e.response.text() : null;

        setError(
          `HTTP ${status ?? "?"} — ${
            text ?? e?.message ?? "Erro ao criar memória."
          }`
        );
      } catch {
        setError(e?.message ?? "Erro ao criar memória.");
      }
    } finally {
      setLoading(false);
    }
  }

  const canSubmit = !!title.trim() && !!content.trim() && !loading;

  return (
    <EditorialCanvas
      title="Criar memória"
      subtitle="Escreva uma lembrança como página viva. A publicação continua sendo decisão explícita do autor."
      actions={
        <EditorialToolbar align="right" style={{ width: "auto" }}>
          <EditorialButton variant="primary" onClick={submit} disabled={!canSubmit}>
            {loading ? "Salvando..." : "Salvar memória"}
          </EditorialButton>
        </EditorialToolbar>
      }
    >
      <div style={{ display: "grid", gap: 14 }}>
        <label style={{ display: "grid", gap: 8 }}>
          <span
            style={{
              color: "var(--hdud-muted)",
              fontSize: 12,
              fontWeight: 950,
              textTransform: "uppercase",
              letterSpacing: ".12em",
            }}
          >
            Título
          </span>

          <input
            style={{
              width: "100%",
              boxSizing: "border-box",
              border: "1px solid var(--hdud-border)",
              borderRadius: 16,
              padding: "13px 14px",
              outline: "none",
              background: "var(--hdud-tone-page-bg)",
              color: "var(--hdud-text)",
              fontSize: 15,
              fontWeight: 850,
            }}
            placeholder="Dê um nome para esta memória"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>

        <label style={{ display: "grid", gap: 8 }}>
          <span
            style={{
              color: "var(--hdud-muted)",
              fontSize: 12,
              fontWeight: 950,
              textTransform: "uppercase",
              letterSpacing: ".12em",
            }}
          >
            Conteúdo
          </span>

          <textarea
            style={{
              width: "100%",
              minHeight: 180,
              boxSizing: "border-box",
              border: "1px solid var(--hdud-border)",
              borderRadius: 18,
              padding: "15px 16px",
              outline: "none",
              resize: "vertical",
              background: "var(--hdud-tone-page-bg)",
              color: "var(--hdud-text)",
              fontSize: 16,
              lineHeight: 1.7,
              fontWeight: 680,
            }}
            placeholder="Conte o que aconteceu, sem pressa."
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </label>

        <div style={{ color: "var(--hdud-muted)", fontSize: 12, fontWeight: 780 }}>
          {loading ? "Executando POST no backend..." : "Pronto para salvar."}
        </div>

        {error ? (
          <EditorialPanel
            variant="soft"
            radius={16}
            padding={14}
            style={{
              borderColor: "var(--hdud-warn-border)",
              background: "color-mix(in srgb, var(--hdud-card) 90%, var(--hdud-warn-bg))",
            }}
          >
            <div style={{ color: "var(--hdud-text)", whiteSpace: "pre-wrap", fontSize: 13, fontWeight: 780 }}>
              {error}
            </div>
          </EditorialPanel>
        ) : null}
      </div>
    </EditorialCanvas>
  );
}
