import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { CSSProperties } from "react";

type AnyRecord = Record<string, any>;
type LoadState = "loading" | "ready" | "empty" | "error";

type StoryMemory = AnyRecord & {
  memory_id?: number;
  id?: number;
  title?: string;
  memory_title?: string;
  summary?: string | null;
  excerpt?: string | null;
  content?: string | null;
  memory_content?: string | null;
  year?: number | string;
  memory_date?: string | null;
  event_date?: string | null;
  created_at?: string | null;
  image_url?: string | null;
  cover_url?: string | null;
  media_url?: string | null;
};

type TimelineItem = AnyRecord & {
  year?: number | string;
  date?: string | null;
  title?: string;
  description?: string;
  memories?: StoryMemory[];
};

type Story = AnyRecord & {
  story_id?: number;
  id?: number;
  narrative_story_id?: number;
  candidate_id?: number;
  source_story_id?: number;
  hypothesis_id?: string;
  title?: string;
  name?: string;
  suggested_title?: string;
  central_theme?: string | null;
  central_question?: string | null;
  question?: string | null;
  subtitle?: string | null;
  summary?: string | null;
  one_line_summary?: string | null;
  description?: string | null;
  narrative_content?: string | null;
  content?: string | null;
  transformation?: string | null;
  main_transformation?: string | null;
  timeline?: TimelineItem[];
  memories?: StoryMemory[];
  related_memories?: StoryMemory[];
  evidence?: AnyRecord[];
  evidence_map?: AnyRecord;
  editorial_plan?: AnyRecord;
  blueprint?: AnyRecord;
  story_blueprint?: AnyRecord;
  hero?: AnyRecord | string | null;
  image_url?: string | null;
  cover_url?: string | null;
  media_url?: string | null;
};

function getToken(): string | null {
  return (
    localStorage.getItem("hdud_access_token") ||
    localStorage.getItem("HDUD_TOKEN") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token")
  );
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((init?.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(path, { ...init, headers });
  let data: any = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (response.status === 401) window.location.assign("/login");
  if (!response.ok) {
    throw new Error(
      data?.error || data?.detail || "Não foi possível carregar as histórias.",
    );
  }
  return data as T;
}

function clean(value: any): string {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function parseEmbedded(value: any): any {
  if (typeof value !== "string") return value;
  const text = value.trim();
  if (!text || !((text.startsWith("{") && text.endsWith("}")) || (text.startsWith("[") && text.endsWith("]")))) {
    return value;
  }
  try {
    return JSON.parse(text);
  } catch {
    return value;
  }
}

function isGenericTitle(value: any): boolean {
  const text = clean(value).toLocaleLowerCase("pt-BR");
  return !text ||
    text === "história descoberta" ||
    text === "historia descoberta" ||
    text === "uma história da sua vida" ||
    text === "uma historia da sua vida";
}

function storyScore(value: any): number {
  if (!value || typeof value !== "object" || Array.isArray(value)) return -1;
  let score = 0;
  if (!isGenericTitle(value.title || value.suggested_title || value.name)) score += 8;
  if (clean(value.central_question || value.question)) score += 6;
  if (clean(value.narrative_content || value.content)) score += 12;
  if (clean(value.transformation || value.main_transformation)) score += 6;
  if (Array.isArray(value.memories) && value.memories.length) score += 4;
  if (value.evidence_map || value.truth_selection || value.story_blueprint || value.blueprint) score += 3;
  return score;
}

function embeddedStoryCandidates(root: any): AnyRecord[] {
  const output: AnyRecord[] = [];
  const seen = new Set<any>();

  const visit = (input: any, depth = 0) => {
    if (depth > 7 || input == null) return;
    const value = parseEmbedded(input);
    if (value == null || typeof value !== "object" || seen.has(value)) return;
    seen.add(value);

    if (!Array.isArray(value)) {
      output.push(value);
      for (const [key, child] of Object.entries(value)) {
        if (
          [
            "payload", "data", "story", "generated_story", "generated_payload",
            "generation_result", "materialized_story", "result", "content_json",
            "story_payload", "story_data", "editorial_plan", "blueprint",
            "story_blueprint", "narrative", "metadata",
          ].includes(key) ||
          typeof child === "object" ||
          (typeof child === "string" && child.trim().startsWith("{"))
        ) {
          visit(child, depth + 1);
        }
      }
      return;
    }

    for (const item of value) visit(item, depth + 1);
  };

  visit(root);
  return output.sort((a, b) => storyScore(b) - storyScore(a));
}

function normalizeStory(raw: Story): Story {
  const candidates = embeddedStoryCandidates(raw);
  const rich = candidates[0] || {};
  const resolvedId =
    raw.story_id ??
    raw.id ??
    raw.narrative_story_id ??
    raw.candidate_id ??
    raw.source_story_id ??
    rich.story_id ??
    rich.id ??
    rich.narrative_story_id ??
    rich.candidate_id ??
    rich.source_story_id;

  return {
    ...raw,
    ...rich,
    story_id: Number(resolvedId) || undefined,
    id: Number(resolvedId) || undefined,
    narrative_story_id: Number(raw.narrative_story_id ?? rich.narrative_story_id ?? resolvedId) || undefined,
    candidate_id: Number(raw.candidate_id ?? rich.candidate_id ?? resolvedId) || undefined,
    timeline: rich.timeline || raw.timeline || [],
    memories: rich.memories || raw.memories || [],
    related_memories: rich.related_memories || raw.related_memories || [],
    evidence: rich.evidence || raw.evidence || [],
    editorial_plan: { ...(raw.editorial_plan || {}), ...(rich.editorial_plan || {}) },
    blueprint: { ...(raw.blueprint || {}), ...(rich.blueprint || {}) },
    story_blueprint: { ...(raw.story_blueprint || {}), ...(rich.story_blueprint || {}) },
  };
}

function storyIdentityKey(story: Story, index: number): string {
  const hypothesis = storyHypothesisId(story);
  if (hypothesis) return `hypothesis:${hypothesis}`;

  const id = storyId(story);
  if (id) return `story:${id}`;

  const title = clean(story.title || story.suggested_title || story.name).toLocaleLowerCase("pt-BR");
  const memoryIds = (Array.isArray(story.memories) ? story.memories : [])
    .map((memory) => Number(memory?.memory_id ?? memory?.id))
    .filter((memoryId) => Number.isInteger(memoryId) && memoryId > 0)
    .sort((a, b) => a - b)
    .join(",");

  return `fallback:${title}:${memoryIds || index}`;
}

function dedupeStories(stories: Story[]): Story[] {
  const unique = new Map<string, Story>();

  stories.forEach((story, index) => {
    const normalized = normalizeStory(story);
    const key = storyIdentityKey(normalized, index);
    const current = unique.get(key);

    if (!current || storyScore(normalized) > storyScore(current)) {
      unique.set(key, normalized);
    }
  });

  return [...unique.values()];
}

function asStories(payload: any): Story[] {
  let list: any[] = [];
  if (Array.isArray(payload)) list = payload;
  else {
    for (const key of ["stories", "items", "data", "candidates"]) {
      if (Array.isArray(payload?.[key])) {
        list = payload[key];
        break;
      }
    }
  }
  return dedupeStories(list.map((item) => normalizeStory(item as Story))).filter((story) => {
    const status = clean(story.status || story.story_status || story.lifecycle_status).toUpperCase();
    return status !== "MATERIALIZED_AS_CHAPTER" && status !== "CHAPTER";
  });
}

function storyId(story: Story): number | null {
  const value = Number(
    story.story_id ??
    story.id ??
    story.narrative_story_id ??
    story.candidate_id ??
    story.source_story_id
  );
  return Number.isInteger(value) && value > 0 ? value : null;
}

function storyHypothesisId(story: Story): string | null {
  const candidates = [story, ...embeddedStoryCandidates(story)];
  for (const source of candidates) {
    const value = clean(source?.hypothesis_id || source?.narrative_hypothesis?.hypothesis_id);
    if (value && /^hypothesis_[a-z0-9_:-]+$/i.test(value)) return value;
  }
  return null;
}

function storyEditorialPath(story: Story): string | null {
  const id = storyId(story);
  if (id) return `/stories/${id}/editorial`;

  const hypothesisId = storyHypothesisId(story);
  if (hypothesisId) return `/stories/${encodeURIComponent(hypothesisId)}/editorial`;

  const actionUrl = clean(
    story.actions?.editorial_url ||
    story.actions?.editorialUrl ||
    story.editorial_url ||
    story.editorialUrl
  );

  if (!actionUrl || /\/(?:null|undefined)\/editorial(?:$|[?#])/i.test(actionUrl)) return null;

  try {
    const url = new URL(actionUrl, window.location.origin);
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return actionUrl.startsWith("/") ? actionUrl : `/${actionUrl}`;
  }
}

function persistStoryNavigationSnapshot(story: Story): void {
  const hypothesisId = storyHypothesisId(story);
  if (!hypothesisId) return;
  try {
    sessionStorage.setItem(`hdud_story_hypothesis:${hypothesisId}`, JSON.stringify(story));
    sessionStorage.setItem("hdud_story_hypothesis:last", hypothesisId);
  } catch {
    // A navegação continua funcionando mesmo quando o storage está indisponível.
  }
}

function safeDate(value: any): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function safeYear(value: any): number | null {
  const numeric = Number(value);
  if (Number.isInteger(numeric) && numeric >= 1800 && numeric <= 2200) return numeric;
  const date = safeDate(value);
  if (date) return date.getUTCFullYear();
  const match = clean(value).match(/\b(18\d{2}|19\d{2}|20\d{2}|21\d{2}|2200)\b/);
  return match ? Number(match[1]) : null;
}

function formatDate(value: any): string | null {
  const date = safeDate(value);
  if (!date) return null;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function titleOf(story: Story): string {
  const candidates = embeddedStoryCandidates(story);
  for (const source of [story, ...candidates]) {
    const value = source.title || source.suggested_title || source.name || source.central_theme;
    if (!isGenericTitle(value)) return clean(value);
  }
  return "Uma história da sua vida";
}

function questionOf(story: Story): string {
  for (const source of [story, ...embeddedStoryCandidates(story)]) {
    const value =
      source.central_question ||
      source.question ||
      source.blueprint?.central_question ||
      source.story_blueprint?.central_question ||
      source.editorial_plan?.central_question ||
      source.subtitle;
    if (clean(value)) return clean(value);
  }
  return "";
}

function transformationOf(story: Story): string {
  for (const source of [story, ...embeddedStoryCandidates(story)]) {
    const value =
      source.transformation ||
      source.main_transformation ||
      source.blueprint?.transformation ||
      source.story_blueprint?.transformation ||
      source.editorial_plan?.transformation ||
      source.editorial_overview?.transformation;
    if (clean(value)) return clean(value);
  }
  return "";
}

function narrativeOf(story: Story): string {
  for (const source of [story, ...embeddedStoryCandidates(story)]) {
    const value =
      source.narrative_content ||
      source.content ||
      source.editorial_plan?.narrative_content ||
      source.story?.narrative_content;
    if (String(value || "").trim()) return String(value).trim();
  }
  return String(story.summary || story.one_line_summary || story.description || "").trim();
}

function summaryOf(story: Story): string {
  return clean(
    story.summary ||
      story.one_line_summary ||
      story.description ||
      story.discovery_copy ||
      transformationOf(story),
  );
}

function memoryId(memory: StoryMemory): number | null {
  const value = Number(memory.memory_id ?? memory.id);
  return Number.isInteger(value) && value > 0 ? value : null;
}

function memoryTitle(memory: StoryMemory): string {
  return clean(memory.title || memory.memory_title || `Memória ${memoryId(memory) ?? ""}`);
}

function memoryDate(memory: StoryMemory): any {
  return memory.memory_date || memory.event_date || memory.date || memory.created_at;
}

function memoryYear(memory: StoryMemory): number | null {
  return safeYear(memory.year) || safeYear(memoryDate(memory));
}

function imageFrom(value: any): string | null {
  if (!value) return null;
  if (typeof value === "string") return value.trim() || null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = imageFrom(item);
      if (found) return found;
    }
    return null;
  }
  if (typeof value === "object") {
    for (const key of [
      "image_url", "cover_url", "hero_url", "media_url", "url", "src",
      "cdn_url", "public_url", "thumbnail_url", "file_url",
    ]) {
      const found = imageFrom(value[key]);
      if (found) return found;
    }
  }
  return null;
}

function memoryImage(memory: StoryMemory): string | null {
  return imageFrom(
    memory.image_url || memory.cover_url || memory.media_url || memory.hero ||
      memory.media || memory.images || memory.attachments,
  );
}

function evidenceMemories(story: Story): StoryMemory[] {
  const output: StoryMemory[] = [];
  const push = (value: any) => {
    if (!value || typeof value !== "object") return;
    const candidate = value.payload && typeof value.payload === "object" ? value.payload : value;
    if (candidate.memory_id || candidate.id || candidate.title || candidate.memory_title) {
      output.push(candidate as StoryMemory);
    }
  };

  (story.evidence || []).forEach(push);
  (story.truth?.used_memories || []).forEach(push);
  (story.truth_selection?.selected || []).forEach(push);
  (story.editorial_plan?.memory_order || []).forEach(push);
  (story.story_blueprint?.used_memories || []).forEach(push);
  (story.blueprint?.used_memories || []).forEach(push);
  return output;
}

function allMemories(story: Story, timeline: TimelineItem[] = []): StoryMemory[] {
  const values: StoryMemory[] = [
    ...(Array.isArray(story.memories) ? story.memories : []),
    ...(Array.isArray(story.related_memories) ? story.related_memories : []),
    ...evidenceMemories(story),
    ...timeline.flatMap((item) => (Array.isArray(item.memories) ? item.memories : [])),
  ];

  const seen = new Set<string>();
  return values.filter((memory) => {
    const key = String(memoryId(memory) ?? `${memoryTitle(memory)}-${memoryDate(memory) || ""}`);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function timelineOf(story: Story, memories: StoryMemory[]): TimelineItem[] {
  const explicit = [
    ...(Array.isArray(story.timeline) ? story.timeline : []),
    ...(Array.isArray(story.editorial_plan?.timeline) ? story.editorial_plan.timeline : []),
  ];

  const source = explicit.length
    ? explicit
    : memories.map((memory) => ({
        year: memoryYear(memory) || "",
        date: memoryDate(memory),
        title: memoryTitle(memory),
        description: clean(memory.summary || memory.excerpt || ""),
        memories: [memory],
      }));

  return source
    .filter((item) => item && (item.title || item.year || item.date))
    .sort((a, b) => {
      const aDate = safeDate(a.date)?.getTime() ?? safeYear(a.year) ?? Number.MAX_SAFE_INTEGER;
      const bDate = safeDate(b.date)?.getTime() ?? safeYear(b.year) ?? Number.MAX_SAFE_INTEGER;
      return aDate - bDate;
    });
}

function splitNarrative(text: string, question: string): string[] {
  let source = text.trim();
  if (question && clean(source.split(/\n+/)[0]) === clean(question)) {
    source = source.replace(source.split(/\n+/)[0], "").trim();
  }
  return source
    .split(/\n\s*\n+/)
    .map((paragraph) => clean(paragraph))
    .filter(Boolean);
}

function mergeStory(base: Story | null, detail: Story | null): Story | null {
  if (!base && !detail) return null;

  const normalizedBase = base ? normalizeStory(base) : null;
  const normalizedDetail = detail ? normalizeStory(detail) : null;
  const merged = {
    ...(normalizedDetail || {}),
    ...(normalizedBase || {}),
    story_id: normalizedBase?.story_id ?? normalizedBase?.id ?? normalizedDetail?.story_id ?? normalizedDetail?.id,
    id: normalizedBase?.id ?? normalizedBase?.story_id ?? normalizedDetail?.id ?? normalizedDetail?.story_id,
    editorial_plan: { ...(normalizedDetail?.editorial_plan || {}), ...(normalizedBase?.editorial_plan || {}) },
    blueprint: { ...(normalizedDetail?.blueprint || {}), ...(normalizedBase?.blueprint || {}) },
    story_blueprint: { ...(normalizedDetail?.story_blueprint || {}), ...(normalizedBase?.story_blueprint || {}) },
    timeline:
      (Array.isArray(normalizedDetail?.timeline) && normalizedDetail!.timeline!.length
        ? normalizedDetail!.timeline
        : normalizedBase?.timeline) || [],
    memories:
      (Array.isArray(normalizedBase?.memories) && normalizedBase!.memories!.length
        ? normalizedBase!.memories
        : normalizedDetail?.memories) || [],
    related_memories:
      (Array.isArray(normalizedBase?.related_memories) && normalizedBase!.related_memories!.length
        ? normalizedBase!.related_memories
        : normalizedDetail?.related_memories) || [],
    evidence:
      (Array.isArray(normalizedBase?.evidence) && normalizedBase!.evidence!.length
        ? normalizedBase!.evidence
        : normalizedDetail?.evidence) || [],
  } as Story;

  if (isGenericTitle(merged.title)) {
    const betterTitle = titleOf(normalizedBase || normalizedDetail || merged);
    merged.title = betterTitle;
  }

  return merged;
}

const serif = '"Cormorant Garamond", "Iowan Old Style", Georgia, serif';
const ink = "var(--hdud-text, #171714)";
const muted = "var(--hdud-muted, #68645e)";
const gold = "var(--hdud-gold, #a86d19)";
const border = "color-mix(in srgb, var(--hdud-border, #d8d0c4) 62%, transparent)";

const page: CSSProperties = {
  minHeight: "100%",
  color: ink,
  background: "radial-gradient(circle at 82% 4%, rgba(189,132,56,.08), transparent 27%), var(--hdud-background, #fffdf9)",
};

const shell: CSSProperties = {
  width: "min(1180px, calc(100% - clamp(32px, 7vw, 96px)))",
  margin: "0 auto",
};

function ReaderStyles() {
  return (
    <style>{`
      .hdud-reader *{box-sizing:border-box}
      .hdud-reader button{font:inherit}
      .hdud-reader .reader-top{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:34px 0 18px}
      .hdud-reader .reader-actions{display:flex;align-items:center;gap:26px}
      .hdud-reader .hero{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(320px,.92fr);gap:clamp(42px,7vw,88px);align-items:center;padding:30px 0 58px}
      .hdud-reader .hero-image{position:relative;min-height:360px;display:flex;align-items:center;justify-content:center}
      .hdud-reader .photo{width:min(100%,500px);aspect-ratio:1.45/1;object-fit:cover;background:#efe7dc;border:10px solid #fff;box-shadow:0 18px 44px rgba(56,42,23,.16);transform:rotate(1.5deg)}
      .hdud-reader .photo-fallback{width:min(100%,500px);aspect-ratio:1.45/1;border:1px solid ${border};background:linear-gradient(135deg,#f8f1e7,#e7d3b7);display:grid;place-items:center;box-shadow:0 18px 44px rgba(56,42,23,.12);transform:rotate(1.5deg)}
      .hdud-reader .photo-mark{font-family:${serif};font-size:72px;color:rgba(168,109,25,.62)}
      .hdud-reader .section{border-top:1px solid ${border};padding:38px 0 42px}
      .hdud-reader .timeline{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));position:relative;margin-top:30px;gap:26px}
      .hdud-reader .timeline:before{content:"";position:absolute;left:0;right:0;top:8px;height:2px;background:${border}}
      .hdud-reader .moment{position:relative;padding:28px 10px 0 0;min-width:0}
      .hdud-reader .moment:before{content:"";position:absolute;top:2px;left:0;width:13px;height:13px;border-radius:50%;background:#b88335;box-shadow:0 0 0 5px var(--hdud-background,#fffdf9)}
      .hdud-reader .memories{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:18px;margin-top:24px}
      .hdud-reader .memory{display:grid;grid-template-columns:88px 1fr;gap:13px;align-items:start;min-width:0;padding-right:16px;border-right:1px solid ${border}}
      .hdud-reader .memory:last-child{border-right:0}
      .hdud-reader .memory-image{width:88px;height:82px;object-fit:cover;border-radius:9px;background:#eee6dc}
      .hdud-reader .memory-placeholder{width:88px;height:82px;border-radius:9px;background:linear-gradient(145deg,#efe6d9,#ddc7a8);display:grid;place-items:center;color:#9c6b29;font-family:${serif};font-size:28px}
      .hdud-reader .transformation{display:grid;grid-template-columns:98px 1fr;gap:24px;align-items:center;padding:26px 34px;border:1px solid rgba(181,126,53,.15);background:linear-gradient(110deg,rgba(181,126,53,.055),rgba(181,126,53,.11));border-radius:14px}
      .hdud-reader .seal{width:88px;height:88px;border-radius:50%;border:1px solid rgba(168,109,25,.28);display:grid;place-items:center;font-family:${serif};font-size:42px;color:#ad741f}
      .hdud-reader .continue{display:flex;justify-content:space-between;align-items:end;gap:28px;padding:38px 0 60px;border-top:1px solid ${border}}
      .hdud-reader .story-list{padding:44px 0 70px}
      .hdud-reader .story-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:28px;align-items:center;padding:30px 0;border-top:1px solid ${border};cursor:pointer}
      .hdud-reader .story-row:hover h2{color:${gold}}
      .hdud-reader .story-index-header{display:flex;align-items:flex-end;justify-content:space-between;gap:36px;padding:14px 0 54px}
      .hdud-reader .refresh-button{border:1px solid rgba(168,109,25,.34);background:transparent;color:${gold};border-radius:999px;padding:12px 18px;cursor:pointer;font-weight:750;white-space:nowrap;transition:background .18s,border-color .18s,transform .18s}
      .hdud-reader .refresh-button:hover{background:rgba(168,109,25,.07);border-color:rgba(168,109,25,.58);transform:translateY(-1px)}
      .hdud-reader .refresh-button:disabled{opacity:.55;cursor:wait;transform:none}
      .hdud-reader .refresh-overlay{position:fixed;inset:0;z-index:1000;background:rgba(24,20,15,.42);backdrop-filter:blur(5px);display:grid;place-items:center;padding:24px}
      .hdud-reader .refresh-dialog{width:min(520px,100%);background:var(--hdud-background,#fffdf9);border:1px solid ${border};box-shadow:0 28px 80px rgba(28,22,15,.24);padding:34px;border-radius:18px}
      .hdud-reader .refresh-dialog-actions{display:flex;justify-content:flex-end;gap:12px;margin-top:28px}
      .hdud-reader .dialog-secondary,.hdud-reader .dialog-primary{border-radius:999px;padding:11px 17px;cursor:pointer;font-weight:750}
      .hdud-reader .dialog-secondary{border:1px solid ${border};background:transparent;color:${ink}}
      .hdud-reader .dialog-primary{border:1px solid ${gold};background:${gold};color:#fff}
      @media(max-width:900px){
        .hdud-reader .hero{grid-template-columns:1fr;padding-top:18px}.hdud-reader .hero-image{min-height:0;order:-1}.hdud-reader .photo,.hdud-reader .photo-fallback{width:100%;max-width:620px}.hdud-reader .transformation{grid-template-columns:1fr}.hdud-reader .seal{display:none}.hdud-reader .story-index-header{align-items:flex-start;flex-direction:column}.hdud-reader .refresh-button{align-self:flex-start}
      }
      @media(max-width:620px){
        .hdud-reader .reader-top{align-items:flex-start}.hdud-reader .reader-actions{gap:14px}.hdud-reader .reader-actions span{display:none}.hdud-reader .memory{grid-template-columns:72px 1fr}.hdud-reader .memory-image,.hdud-reader .memory-placeholder{width:72px;height:70px}.hdud-reader .continue{align-items:flex-start;flex-direction:column}.hdud-reader .story-row{grid-template-columns:1fr}.hdud-reader .transformation{padding:24px}
      }
    `}</style>
  );
}

function IconButton({ children, onClick, label }: { children: React.ReactNode; onClick?: () => void; label: string }) {
  return (
    <button onClick={onClick} aria-label={label} style={{ border: 0, background: "transparent", padding: 0, cursor: "pointer", color: ink, display: "inline-flex", alignItems: "center", gap: 8 }}>
      {children}
    </button>
  );
}

function Loading({ label = "Abrindo sua história..." }: { label?: string }) {
  return <div style={{ ...shell, padding: "90px 0", fontFamily: serif, fontSize: 30 }}>{label}</div>;
}

function ErrorView({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div style={{ ...shell, padding: "90px 0" }}>
      <h1 style={{ fontFamily: serif, fontSize: 44, margin: 0 }}>Esta página não pôde ser aberta.</h1>
      <p style={{ color: muted, lineHeight: 1.7 }}>{message}</p>
      <button onClick={retry} style={{ border: 0, background: "transparent", padding: 0, color: gold, cursor: "pointer", fontWeight: 700 }}>Tentar novamente →</button>
    </div>
  );
}

function StoriesIndex({ onOpenStory }: { onOpenStory: (story: Story) => void }) {
  const navigate = useNavigate();
  const openStory = (story: Story) => {
    if (!storyEditorialPath(story)) return;
    onOpenStory(story);
  };
  const [state, setState] = useState<LoadState>("loading");
  const [stories, setStories] = useState<Story[]>([]);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [confirmRefresh, setConfirmRefresh] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [authorMemories, setAuthorMemories] = useState<StoryMemory[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newSelectedIds, setNewSelectedIds] = useState<number[]>([]);
  const [creating, setCreating] = useState(false);
  const [loadingMemories, setLoadingMemories] = useState(false);

  const load = async () => {
    setState("loading");
    setError("");
    try {
      const payload = await apiJson<any>("/api/stories?limit=24&showAll=true");
      const list = asStories(payload);
      setStories(list);
      setState(list.length ? "ready" : "empty");
    } catch (err: any) {
      setError(err?.message || "Não foi possível carregar as histórias.");
      setState("error");
    }
  };

  const refreshStories = async () => {
    setConfirmRefresh(false);
    setRefreshing(true);
    setError("");
    try {
      const discoveryPayload = await apiJson<any>("/api/stories/discover", {
        method: "POST",
        body: JSON.stringify({ limit: 300, showAll: true }),
      });

      const payload = await apiJson<any>("/api/stories?limit=24&showAll=true");
      const persistedStories = asStories(payload);
      const discoveredStories = asStories(discoveryPayload);
      const list = dedupeStories([
        ...discoveredStories,
        ...persistedStories,
      ]);

      setStories(list);
      setState(list.length ? "ready" : "empty");

      if (!list.length) {
        setError("A análise terminou, mas nenhuma história foi materializada. Suas histórias anteriores foram preservadas.");
      }
    } catch (err: any) {
      setError(err?.message || "Não foi possível atualizar as histórias.");
      setState((current) => (stories.length ? "ready" : current === "loading" ? "empty" : current));
    } finally {
      setRefreshing(false);
    }
  };

  const openCreateStory = async () => {
    setCreateOpen(true);
    setError("");
    if (authorMemories.length) return;
    setLoadingMemories(true);
    try {
      const payload = await apiJson<{ memories?: StoryMemory[] }>("/api/stories/author-memories?limit=300");
      setAuthorMemories(Array.isArray(payload.memories) ? payload.memories : []);
    } catch (err: any) {
      setError(err?.message || "Não foi possível carregar suas memórias.");
    } finally {
      setLoadingMemories(false);
    }
  };

  const toggleNewMemory = (id: number) => {
    setNewSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  };

  const createAuthorStory = async () => {
    if (newTitle.trim().length < 2 || !newSelectedIds.length || creating) return;
    setCreating(true);
    setError("");
    try {
      const payload = await apiJson<{ story_id?: number; editorial_url?: string }>("/api/stories/author-created", {
        method: "POST",
        body: JSON.stringify({
          title: newTitle.trim(),
          description: newDescription.trim(),
          origin: "CREATED_BY_AUTHOR",
          selected_memory_ids: newSelectedIds,
        }),
      });
      const storyId = Number(payload.story_id);
      if (!Number.isInteger(storyId) || storyId <= 0) {
        throw new Error("A nova História foi criada sem identificador válido.");
      }
      setCreateOpen(false);
      navigate(payload.editorial_url || `/stories/${storyId}/editorial`);
    } catch (err: any) {
      setError(err?.message || "Não foi possível começar esta História.");
    } finally {
      setCreating(false);
    }
  };

  useEffect(() => { void load(); }, []);

  return (
    <main className="hdud-reader" style={page}>
      <ReaderStyles />
      {state === "loading" && <Loading label="Abrindo suas histórias..." />}
      {state === "error" && <ErrorView message={error} retry={() => void load()} />}
      {state === "empty" && (
        <div style={{ ...shell, padding: "90px 0" }}>
          <h1 style={{ fontFamily: serif, fontSize: "clamp(44px,7vw,76px)", lineHeight: .98, margin: 0 }}>Suas histórias começam nas memórias.</h1>
          <p style={{ color: muted, fontSize: 17, lineHeight: 1.75, maxWidth: 620 }}>Quando memórias suficientes formarem uma trajetória, a HDUD poderá transformá-las em histórias para serem lidas.</p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 18 }}>
            <button className="refresh-button" disabled={refreshing} onClick={() => setConfirmRefresh(true)}>
              {refreshing ? "Descobrindo histórias..." : "Descobrir histórias"}
            </button>
            <button className="refresh-button" disabled={creating} onClick={() => void openCreateStory()}>
              Começar uma história
            </button>
          </div>
        </div>
      )}
      {state === "ready" && (
        <div style={shell} className="story-list">
          <header className="story-index-header">
            <div>
              <p style={{ margin: 0, color: gold, fontSize: 13, letterSpacing: ".12em", textTransform: "uppercase", fontWeight: 700 }}>Histórias</p>
              <h1 style={{ margin: "12px 0 0", fontFamily: serif, fontSize: "clamp(48px,7vw,82px)", lineHeight: .95, letterSpacing: "-.035em", fontWeight: 600 }}>Capítulos que a sua vida já começou a escrever.</h1>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "flex-end" }}>
              <button className="refresh-button" disabled={refreshing} onClick={() => setConfirmRefresh(true)}>
                {refreshing ? "Atualizando histórias..." : "Descobrir histórias"}
              </button>
              <button className="refresh-button" disabled={creating} onClick={() => void openCreateStory()}>
                Começar uma história
              </button>
            </div>
          </header>
          {stories.map((story) => {
            const id = storyId(story);
            const editorialPath = storyEditorialPath(story);
            return (
              <article
                key={id ?? editorialPath ?? titleOf(story)}
                className="story-row"
                role="link"
                tabIndex={editorialPath ? 0 : -1}
                onClick={() => openStory(story)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openStory(story);
                  }
                }}
              >
                <div>
                  {questionOf(story) && <p style={{ margin: 0, color: gold, fontFamily: serif, fontSize: 20 }}>{questionOf(story)}</p>}
                  <h2 style={{ margin: "8px 0 0", fontFamily: serif, fontSize: "clamp(32px,4vw,48px)", lineHeight: 1.02, letterSpacing: "-.025em", fontWeight: 600, transition: "color .18s" }}>{titleOf(story)}</h2>
                  {summaryOf(story) && <p style={{ margin: "13px 0 0", color: muted, fontSize: 15, lineHeight: 1.7, maxWidth: 760 }}>{summaryOf(story)}</p>}
                </div>
                <button
                  type="button"
                  aria-label={`Revisar história ${titleOf(story)}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    openStory(story);
                  }}
                  disabled={!editorialPath}
                  style={{ border: 0, background: "transparent", padding: 8, cursor: editorialPath ? "pointer" : "default", color: ink, fontSize: 26, opacity: editorialPath ? 1 : .35 }}
                >
                  Revisar história →
                </button>
              </article>
            );
          })}
        </div>
      )}
      {createOpen && (
        <div className="refresh-dialog-backdrop" role="presentation" onMouseDown={() => !creating && setCreateOpen(false)}>
          <section className="refresh-dialog" role="dialog" aria-modal="true" aria-label="Nova História" onMouseDown={(event) => event.stopPropagation()} style={{ maxWidth: 760 }}>
            <p style={{ margin: 0, color: gold, fontSize: 12, letterSpacing: ".12em", textTransform: "uppercase", fontWeight: 700 }}>Nova História</p>
            <h2 style={{ margin: "10px 0 0", fontFamily: serif, fontSize: 38, lineHeight: 1.02, fontWeight: 600 }}>Comece pela história que você deseja contar.</h2>

            <label style={{ display: "block", marginTop: 24, fontWeight: 700 }}>
              Título
              <input
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                maxLength={220}
                autoFocus
                style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 8, padding: "13px 14px", border: "1px solid rgba(48,42,34,.18)", borderRadius: 10, background: "#fff", font: "inherit" }}
              />
            </label>

            <label style={{ display: "block", marginTop: 18, fontWeight: 700 }}>
              Do que esta história trata?
              <textarea
                value={newDescription}
                onChange={(event) => setNewDescription(event.target.value)}
                maxLength={300}
                rows={3}
                style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 8, padding: "13px 14px", border: "1px solid rgba(48,42,34,.18)", borderRadius: 10, resize: "vertical", background: "#fff", font: "inherit" }}
              />
            </label>

            <div style={{ marginTop: 22 }}>
              <strong>Escolha as memórias</strong>
              <p style={{ margin: "5px 0 12px", color: muted, fontSize: 14 }}>Adicione ou remova memórias antes de gerar o manuscrito.</p>
              <div style={{ maxHeight: 280, overflowY: "auto", borderTop: "1px solid rgba(48,42,34,.12)", borderBottom: "1px solid rgba(48,42,34,.12)" }}>
                {loadingMemories && <p style={{ color: muted }}>Carregando suas memórias...</p>}
                {!loadingMemories && !authorMemories.length && <p style={{ color: muted }}>Nenhuma memória disponível.</p>}
                {authorMemories.map((memory) => {
                  const id = memoryId(memory);
                  if (!id) return null;
                  const checked = newSelectedIds.includes(id);
                  return (
                    <label key={id} style={{ display: "flex", gap: 12, padding: "13px 4px", borderBottom: "1px solid rgba(48,42,34,.08)", cursor: "pointer", alignItems: "flex-start" }}>
                      <input type="checkbox" checked={checked} onChange={() => toggleNewMemory(id)} style={{ marginTop: 4 }} />
                      <span>
                        <span style={{ display: "block", fontWeight: 700 }}>{memoryTitle(memory)}</span>
                        <span style={{ display: "block", marginTop: 3, color: muted, fontSize: 13 }}>● Adicionada por você</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="refresh-dialog-actions">
              <button className="dialog-secondary" disabled={creating} onClick={() => setCreateOpen(false)}>Cancelar</button>
              <button className="dialog-primary" disabled={creating || newTitle.trim().length < 2 || !newSelectedIds.length} onClick={() => void createAuthorStory()}>
                {creating ? "Criando..." : "Continuar para o manuscrito"}
              </button>
            </div>
          </section>
        </div>
      )}

      {confirmRefresh && (
        <div className="refresh-overlay" role="presentation" onMouseDown={() => !refreshing && setConfirmRefresh(false)}>
          <section className="refresh-dialog" role="dialog" aria-modal="true" aria-labelledby="refresh-stories-title" onMouseDown={(event) => event.stopPropagation()}>
            <p style={{ margin: 0, color: gold, fontSize: 12, letterSpacing: ".12em", textTransform: "uppercase", fontWeight: 800 }}>Histórias</p>
            <h2 id="refresh-stories-title" style={{ margin: "10px 0 0", fontFamily: serif, fontSize: 38, lineHeight: 1.02, fontWeight: 600 }}>Atualizar suas histórias?</h2>
            <p style={{ margin: "16px 0 0", color: muted, fontSize: 15, lineHeight: 1.72 }}>A HDUD irá reavaliar suas memórias atuais e reconstruir as histórias materializadas. As histórias existentes continuarão visíveis até a nova geração terminar.</p>
            <div className="refresh-dialog-actions">
              <button className="dialog-secondary" disabled={refreshing} onClick={() => setConfirmRefresh(false)}>Cancelar</button>
              <button className="dialog-primary" disabled={refreshing} onClick={() => void refreshStories()}>{refreshing ? "Atualizando..." : "Atualizar histórias"}</button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default function StoriesPage() {
  const navigate = useNavigate();

  const openStory = (story: Story) => {
    const path = storyEditorialPath(story);
    if (!path) return;
    persistStoryNavigationSnapshot(story);
    navigate(path);
  };

  return <StoriesIndex onOpenStory={openStory} />;
}
