// C:\HDUD_DATA\hdud-web-app\src\pages\hooks\useCognitiveProfileRuntime.ts

import { useEffect, useMemo, useState } from "react";
import {
  getCognitiveProfileBundle,
  type CognitiveEngineResult,
} from "../services/cognitive-profile.service";

export type CognitiveRuntimeStat = [string, string];

export type CognitiveRuntimeLifePoint = {
  year: string;
  text: string;
  x: number;
  y: number;
};

export type CognitiveRuntimeEvidence = {
  label: string;
  source: string;
  count?: number;
  raw?: any;
};

export type CognitiveProfileRuntime = {
  loading: boolean;
  error: string | null;
  warnings: string[];
  raw: Record<string, CognitiveEngineResult<any> | null>;

  identityStats: CognitiveRuntimeStat[];
  persistentSymbols: string[];
  lifeEras: string[][];
  lifeLine: CognitiveRuntimeLifePoint[];
  gravity: string[][];

  resonance: any[];
  chapters: any[];
  synthesis: string;
  evidence: CognitiveRuntimeEvidence[];

  refresh: () => Promise<void>;
};

type TimelineEvent = {
  year: number | null;
  dateText: string;
  title: string;
  summary: string;
  score: number;
  polarity: "rise" | "fall" | "steady";
  raw: any;
};

type EraBucket = {
  title: string;
  summary: string;
  startYear: number | null;
  endYear: number | null;
  events: TimelineEvent[];
  score: number;
};

function readToken() {
  if (typeof window === "undefined") return null;

  return (
    localStorage.getItem("hdud_token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("authToken") ||
    sessionStorage.getItem("hdud_token") ||
    sessionStorage.getItem("token") ||
    sessionStorage.getItem("authToken")
  );
}

function isPlainObject(value: any) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function uniqueByText<T>(items: T[], getText: (item: T) => string) {
  const seen = new Set<string>();
  const output: T[] = [];

  for (const item of items) {
    const key = getText(item).trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    output.push(item);
  }

  return output;
}

function firstText(...values: any[]) {
  for (const value of values) {
    if (value == null) continue;
    const text = String(value).trim();
    if (text) return text;
  }
  return "";
}

function clampNumber(value: any, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function percent(value: any, fallback = 0) {
  const n = clampNumber(value, fallback);
  const normalized = n <= 1 && n > 0 ? Math.round(n * 100) : Math.round(n);
  return `${Math.max(0, Math.min(100, normalized))}%`;
}


function humanizeRuntimeLabel(value: any, fallback = "Em formação") {
  const raw = firstText(value, fallback);
  const normalized = raw.trim().toUpperCase();

  const map: Record<string, string> = {
    CHILDHOOD: "Infância",
    STUDIES: "Estudos e Formação",
    FAMILY: "Família",
    CAREER: "Carreira",
    RELATIONSHIPS: "Relações",
    OTHER: "Outras Memórias",
    ORIGIN: "Origem",
    LOVE_BOND: "Vínculo Afetivo",
    DISPLACEMENT: "Deslocamento",
    ASCENSION: "Ascensão",
    RUPTURE: "Ruptura",
    UNCLASSIFIED_ARC: "Arco em Classificação",
    UNCLASSIFIED_EMOTIONAL_THREAD: "Fio Emocional em Classificação",
  };

  if (map[normalized]) return map[normalized];
  if (/sem fase narrativa definida/i.test(raw)) return "Base Autobiográfica";

  return raw
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function summarizeRuntimePeriod(item: any) {
  const total = clampNumber(item?.total_memories, 0);
  const span = clampNumber(item?.timeline_span_days, 0);
  const role = humanizeRuntimeLabel(item?.period_role || item?.book_function || item?.section_role || item?.candidate_type, "fase narrativa");

  const memoryText = total === 1 ? "1 memória real" : `${total} memórias reais`;
  const spanText = span > 0 ? ` em ${span} dias de trajetória registrada` : "";

  return `${memoryText}${spanText}. Papel narrativo: ${role}.`;
}

function normalizeScore(value: any, fallback = 55) {
  const n = clampNumber(value, fallback);
  const normalized = n <= 1 && n > 0 ? Math.round(n * 100) : Math.round(n);
  return Math.max(0, Math.min(100, normalized));
}

function unwrapPayload(value: any): any {
  if (typeof value === "string") {
    const clean = value.trim();
    if ((clean.startsWith("{") && clean.endsWith("}")) || (clean.startsWith("[") && clean.endsWith("]"))) {
      try {
        return unwrapPayload(JSON.parse(clean));
      } catch {
        return value;
      }
    }
  }

  if (!isPlainObject(value)) return value;

  const rootHasUsefulKeys = [
    "symbolic_patterns",
    "emotional_callbacks",
    "dominant_symbols",
    "identity_symbols",
    "narrative_resonance",
    "resonance_pairs",
    "dominant_resonances",
    "autobiographical_callbacks",
    "resonance_summary",
    "eras",
    "life_eras",
    "life_periods",
    "life_timeline",
    "narrative_eras",
    "book_structure",
    "chapter_candidates",
    "book_summary",
    "core_arcs",
    "symbolic_backbone",
    "relationship_backbone",
    "continuity_timeline",
    "turning_points",
    "irreversible_events",
    "timeline",
    "events",
    "significant_events",
    "life_events",
    "chapters",
    "book_chapters",
    "fundamental_chapters",
    "continuity_score",
    "dominant_themes",
    "persistent_traits",
    "archetypes",
    "summary",
    "synthesis",
  ].some((key) => value[key] != null);

  if (rootHasUsefulKeys) return value;

  const candidates = [
    "payload",
    "data",
    "result",
    "results",
    "profile",
    "cognitive_profile",
    "author_cognitive_profile",
    "symbolic_recurrence",
    "recurrence",
    "resonance",
    "memory_resonance",
    "continuity",
    "narrative_continuity",
    "life_timeline",
    "timeline",
    "life_event_significance",
    "significance",
    "book_orchestration",
    "book",
  ];

  for (const key of candidates) {
    const nested = value[key];
    if (nested && (Array.isArray(nested) || isPlainObject(nested))) {
      return nested;
    }
  }

  return value;
}

function pickPayload(result: CognitiveEngineResult<any> | null) {
  if (!result?.data) return null;
  return unwrapPayload(result.data);
}

function payloadRoots(value: any): any[] {
  const roots: any[] = [];
  const seen = new Set<any>();

  function push(candidate: any, depth = 0) {
    if (candidate == null || depth > 5) return;

    const normalized = unwrapPayload(candidate);
    if (normalized == null) return;

    if (Array.isArray(normalized)) {
      if (!seen.has(normalized)) {
        seen.add(normalized);
        roots.push(normalized);
      }
      return;
    }

    if (!isPlainObject(normalized)) return;

    if (!seen.has(normalized)) {
      seen.add(normalized);
      roots.push(normalized);
    }

    for (const key of ["payload", "data", "result", "results", "profile", "life_timeline", "book_orchestration", "book", "timeline", "significance"]) {
      const child = normalized[key];
      if (child != null) push(child, depth + 1);
    }
  }

  push(value);
  return roots;
}

function collectArraysFromRoots(root: any, keys: string[]) {
  const output: any[] = [];
  const seen = new Set<string>();

  for (const candidate of payloadRoots(root)) {
    const arrays = Array.isArray(candidate)
      ? candidate
      : collectArrays(candidate, keys);

    for (const item of arrays) {
      const key = firstText(
        item?.timeline_event_id,
        item?.memory_id,
        item?.period_index,
        item?.era_index,
        item?.section_index,
        item?.arc_index,
        item?.candidate_type && item?.suggested_title ? `${item.candidate_type}:${item.suggested_title}` : "",
        item?.title,
        item?.suggested_title,
        item?.period_label,
        item?.era_label,
        JSON.stringify(item).slice(0, 180)
      );
      if (seen.has(key)) continue;
      seen.add(key);
      output.push(item);
    }
  }

  return output;
}

function visit(value: any, fn: (value: any, key?: string) => void, depth = 0) {
  if (value == null || depth > 7) return;

  if (Array.isArray(value)) {
    fn(value);
    value.forEach((item) => visit(item, fn, depth + 1));
    return;
  }

  if (!isPlainObject(value)) return;

  for (const [key, child] of Object.entries(value)) {
    fn(child, key);
    visit(child, fn, depth + 1);
  }
}

function collectArrays(root: any, keys: string[]) {
  const keySet = new Set(keys.map((k) => k.toLowerCase()));
  const output: any[] = [];

  visit(root, (value, key) => {
    if (!key || !Array.isArray(value)) return;
    const normalizedKey = key.toLowerCase();
    if (keySet.has(normalizedKey)) {
      output.push(...value);
    }
  });

  return output;
}

function collectFirstValue(root: any, keys: string[]) {
  const keySet = new Set(keys.map((k) => k.toLowerCase()));
  let found: any = null;

  visit(root, (value, key) => {
    if (found != null || !key) return;
    const normalizedKey = key.toLowerCase();
    if (
      keySet.has(normalizedKey) &&
      value != null &&
      !Array.isArray(value) &&
      !isPlainObject(value)
    ) {
      found = value;
    }
  });

  return found;
}

function countAvailableEvidence(root: any) {
  if (!root) return 0;

  let count = 0;
  visit(root, (value) => {
    if (Array.isArray(value)) count += value.length;
  });

  return count;
}

function itemLabel(item: any) {
  return firstText(
    item?.label,
    item?.title,
    item?.name,
    item?.theme,
    item?.symbol,
    item?.entity_name,
    item?.chapter_title,
    item?.suggested_title,
    item?.period_label,
    item?.era_label,
    item?.arc_label,
    item?.cluster_label,
    item?.memory_title,
    item?.identity_axis,
    typeof item === "string" ? item : ""
  );
}

function itemSummary(item: any) {
  return firstText(
    item?.summary,
    item?.description,
    item?.preview,
    item?.narrative_summary,
    item?.interpretation,
    item?.reason,
    item?.meaning,
    item?.purpose,
    item?.narrative_intent,
    item?.book_function,
    item?.period_role,
    item?.book_role,
    item?.source_policy,
    item?.content,
    item?.body
  );
}

function itemScore(item: any, fallback = 75) {
  return (
    item?.score ??
    item?.weight ??
    item?.intensity ??
    item?.relevance ??
    item?.importance ??
    item?.impact_score ??
    item?.narrative_weight ??
    item?.identity_weight ??
    item?.recurrence_score ??
    item?.resonance_score ??
    item?.emotional_weight_avg ??
    item?.narrative_importance_avg ??
    item?.significance_score ??
    item?.continuity_score ??
    item?.life_impact_score ??
    item?.book_readiness_score ??
    item?.arc_strength ??
    item?.cluster_strength ??
    item?.total_memories ??
    fallback
  );
}

function extractYear(value: any): number | null {
  if (value == null) return null;

  if (typeof value === "number" && Number.isFinite(value)) {
    const rounded = Math.round(value);
    return rounded >= 1800 && rounded <= 2200 ? rounded : null;
  }

  const text = String(value);
  const match = text.match(/(?:18|19|20|21)\d{2}/);
  if (!match) return null;

  const year = Number(match[0]);
  return Number.isFinite(year) ? year : null;
}

function eventDateText(item: any) {
  return firstText(
    item?.year,
    item?.event_year,
    item?.date,
    item?.event_date,
    item?.memory_date,
    item?.timeline_at,
    item?.first_at,
    item?.last_at,
    item?.first_memory_at,
    item?.last_memory_at,
    item?.narrated_date,
    item?.created_at,
    item?.published_at,
    item?.updated_at
  );
}

function collectTimelineEvents(significance: any, timeline: any, continuity?: any): TimelineEvent[] {
  const rawEvents = [
    ...collectArraysFromRoots(significance || {}, [
      "events",
      "significant_events",
      "life_events",
      "turning_points",
      "transformations",
      "timeline",
      "memories",
      "items",
      "results",
    ]),
    ...collectArraysFromRoots(timeline || {}, [
      "events",
      "life_timeline",
      "timeline",
      "turning_points",
      "irreversible_events",
      "continuity_timeline",
      "milestones",
      "memories",
      "life_events",
      "items",
      "results",
    ]),
    ...collectArraysFromRoots(continuity || {}, [
      "events",
      "turning_points",
      "continuity_events",
      "identity_events",
    ]),
  ];

  const normalized = rawEvents
    .map((event, index) => {
      const dateText = eventDateText(event);
      const year = extractYear(dateText);
      const title = firstText(
        event?.title,
        event?.label,
        event?.memory_title,
        event?.event_title,
        event?.chapter_title,
        event?.theme,
        `Evento ${index + 1}`
      );
      const summary = firstText(
        itemSummary(event),
        "Evento significativo detectado pelos motores cognitivos."
      );
      const score = normalizeScore(itemScore(event, index === 0 ? 72 : 58), index === 0 ? 72 : 58);
      const text = `${title} ${summary}`.toLowerCase();
      const polarity: TimelineEvent["polarity"] =
        /ruptura|perda|dor|luto|queda|crise|cirurgia|internação|trauma|separação|fim/.test(text)
          ? "fall"
          : /reconstru|renasc|crescimento|virada|nascimento|conquista|expans|começo|fundação|legado/.test(text)
            ? "rise"
            : "steady";

      return {
        year,
        dateText,
        title,
        summary,
        score,
        polarity,
        raw: event,
      };
    })
    .filter((event) => Boolean(event.title));

  return uniqueByText(normalized, (event) => `${event.year || "sem-ano"}-${event.title}`).sort((a, b) => {
    if (a.year == null && b.year == null) return 0;
    if (a.year == null) return 1;
    if (b.year == null) return -1;
    return a.year - b.year;
  });
}

function nameEraByPosition(index: number, total: number, bucket: EraBucket) {
  const text = `${bucket.title} ${bucket.summary}`.toLowerCase();

  if (/infância|criança|família|pai|mãe|casa|origem/.test(text)) return "Infância e Origem";
  if (/juventude|escola|formação|faculdade|aprendizado|descoberta/.test(text)) return "Formação e Descoberta";
  if (/trabalho|carreira|construção|projeto|profissão|família|casamento/.test(text)) return "Construção da Vida";
  if (/ruptura|crise|dor|cirurgia|perda|transição|mudança/.test(text)) return "Transição e Ruptura";
  if (/reconstru|renasc|cura|retorno|superação|recomeço/.test(text)) return "Reconstrução";
  if (/legado|filho|memória|livro|história|continuidade/.test(text)) return "Legado e Continuidade";

  if (total <= 1) return "Em formação";
  if (index === 0) return "Origem";
  if (index === total - 1) return "Continuidade";
  if (index === total - 2) return "Reconstrução";
  return "Transição";
}

function summarizeEra(bucket: EraBucket) {
  const period = bucket.startYear && bucket.endYear
    ? bucket.startYear === bucket.endYear
      ? String(bucket.startYear)
      : `${bucket.startYear}–${bucket.endYear}`
    : "período sem data consolidada";

  const dominant = bucket.events
    .slice()
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((event) => event.title)
    .filter(Boolean);

  if (dominant.length) {
    return `${period}. Fase marcada por ${dominant.join(" e ")}.`;
  }

  return `${period}. Fase detectada a partir da densidade temporal das memórias reais do autor.`;
}

function buildLifeEras(timeline: any, significance: any, continuity: any): string[][] {
  const explicitEras = collectArraysFromRoots(timeline || {}, [
    "eras",
    "life_eras",
    "life_periods",
    "life_timeline",
    "narrative_eras",
    "timeline_eras",
    "phases",
    "life_phases",
    "periods",
  ]);

  if (explicitEras.length) {
    const mapped = explicitEras
      .map((era, index) => [
        humanizeRuntimeLabel(
          firstText(era?.title, era?.name, era?.label, era?.period_label, era?.era_label, era?.phase, era?.phase_code, `Era ${index + 1}`)
        ),
        firstText(
          era?.summary,
          era?.description,
          era?.narrative_summary,
          era?.dominant_theme,
          era?.meaning,
          summarizeRuntimePeriod(era),
          "Fase detectada a partir das memórias reais do autor."
        ),
      ])
      .filter(([title]) => Boolean(title))
      .slice(0, 6);

    if (mapped.length) return mapped;
  }

  const events = collectTimelineEvents(significance, timeline, continuity);
  if (!events.length) return [];

  const dated = events.filter((event) => event.year != null) as Array<TimelineEvent & { year: number }>;

  if (dated.length < 3) {
    return events.slice(0, 4).map((event, index) => [
      nameEraByPosition(index, Math.min(events.length, 4), {
        title: event.title,
        summary: event.summary,
        startYear: event.year,
        endYear: event.year,
        events: [event],
        score: event.score,
      }),
      event.year ? `${event.year}. ${event.summary}` : event.summary,
    ]);
  }

  const minYear = dated[0].year;
  const maxYear = dated[dated.length - 1].year;
  const span = Math.max(1, maxYear - minYear);
  const desiredBuckets = Math.min(6, Math.max(3, Math.ceil(dated.length / 3)));
  const bucketSize = Math.max(1, Math.ceil(span / desiredBuckets));
  const buckets: EraBucket[] = [];

  for (const event of dated) {
    const bucketIndex = Math.min(desiredBuckets - 1, Math.floor((event.year - minYear) / bucketSize));
    if (!buckets[bucketIndex]) {
      buckets[bucketIndex] = {
        title: "",
        summary: "",
        startYear: null,
        endYear: null,
        events: [],
        score: 0,
      };
    }
    buckets[bucketIndex].events.push(event);
  }

  const compact = buckets
    .filter(Boolean)
    .map((bucket) => {
      const years = bucket.events.map((event) => event.year).filter((year): year is number => year != null);
      const score = Math.round(bucket.events.reduce((sum, event) => sum + event.score, 0) / Math.max(1, bucket.events.length));
      return {
        ...bucket,
        startYear: years.length ? Math.min(...years) : null,
        endYear: years.length ? Math.max(...years) : null,
        score,
      };
    })
    .slice(0, 6);

  return compact.map((bucket, index) => {
    const namedBucket = {
      ...bucket,
      title: bucket.events.map((event) => event.title).join(" "),
      summary: bucket.events.map((event) => event.summary).join(" "),
    };
    return [nameEraByPosition(index, compact.length, namedBucket), summarizeEra(bucket)];
  });
}

function buildAutobiographicalECG(significance: any, timeline: any, continuity: any): CognitiveRuntimeLifePoint[] {
  const events = collectTimelineEvents(significance, timeline, continuity);
  if (!events.length) return [];

  const selected = events
    .slice()
    .sort((a, b) => {
      const ay = a.year ?? 9999;
      const by = b.year ?? 9999;
      if (ay !== by) return ay - by;
      return b.score - a.score;
    })
    .slice(0, 6);

  const count = selected.length;
  const minX = 78;
  const maxX = 622;
  const span = Math.max(1, count - 1);

  return selected.map((event, index) => {
    const score = normalizeScore(event.score, 55);
    const x = Math.round(minX + ((maxX - minX) * index) / span);
    const baseY = event.polarity === "fall" ? 206 : event.polarity === "rise" ? 78 : 150;
    const intensity = Math.round((score / 100) * 48);
    const y = event.polarity === "fall"
      ? Math.min(230, baseY + Math.round(intensity * 0.45))
      : event.polarity === "rise"
        ? Math.max(54, baseY - Math.round(intensity * 0.35))
        : Math.max(108, Math.min(188, 170 - Math.round(intensity * 0.35)));

    return {
      year: event.year ? String(event.year) : String(index + 1).padStart(2, "0"),
      text: event.title || event.summary || "Evento significativo detectado",
      x,
      y,
    };
  });
}

function extractCognitiveProfileStats(
  profile: any,
  symbolic: any,
  continuity: any,
  resonance: any
): CognitiveRuntimeStat[] {
  const themes = [
    ...collectArrays(profile || {}, [
      "dominant_themes",
      "themes",
      "identity_themes",
      "recurring_themes",
      "narrative_themes",
      "patterns",
    ]),
    ...collectArrays(symbolic || {}, [
      "symbolic_patterns",
      "dominant_symbols",
      "identity_symbols",
      "emotional_callbacks",
    ]),
    ...collectArrays(continuity || {}, [
      "patterns",
      "themes",
      "continuities",
      "identity_patterns",
    ]),
  ];

  const traits = collectArrays(profile || {}, [
    "persistent_traits",
    "traits",
    "identity_traits",
    "observed_traits",
    "author_traits",
  ]);

  const archetypes = collectArrays(profile || {}, [
    "autobiographical_archetypes",
    "archetypes",
    "observed_archetypes",
  ]);

  const continuityScore =
    collectFirstValue(profile, [
      "continuity_score",
      "identity_continuity_score",
      "continuity",
      "score",
    ]) ??
    collectFirstValue(continuity, [
      "continuity_score",
      "identity_continuity_score",
      "score",
    ]) ??
    collectFirstValue(symbolic?.narrative_resonance, ["resonance_score"]) ??
    collectFirstValue(symbolic, ["resonance_score", "recurrence_score"]) ??
    collectFirstValue(resonance?.resonance_summary, ["resonance_score"]) ??
    (themes.length || traits.length ? 65 : 0);

  return [
    [percent(continuityScore, 0), "continuidade identitária"],
    [String(Math.max(themes.length, traits.length)), "temas/traços observados"],
    [String(archetypes.length), "arquétipos autobiográficos"],
  ];
}

function extractSymbols(symbolic: any): string[] {
  const candidates = [
    ...collectArrays(symbolic || {}, [
      "symbols",
      "recurrences",
      "symbolic_recurrence",
      "symbolic_recurrences",
      "symbolic_patterns",
      "persistent_symbols",
      "dominant_symbols",
      "identity_symbols",
      "emotional_callbacks",
      "items",
      "results",
      "people",
      "persons",
      "places",
      "locations",
      "objects",
      "expressions",
      "events",
      "entities",
      "themes",
    ]),
  ];

  const labels = candidates.map(itemLabel).filter(Boolean);
  return [...new Set(labels)].slice(0, 8);
}

function extractGravity(profile: any, continuity: any, resonance: any, symbolic: any): string[][] {
  const candidates = [
    ...collectArrays(profile || {}, ["dominant_themes", "themes", "persistent_traits", "patterns", "identity_themes"]),
    ...collectArrays(continuity || {}, ["patterns", "themes", "continuities", "identity_patterns"]),
    ...collectArrays(resonance || {}, ["themes", "patterns", "resonances", "items", "dominant_resonances"]),
    ...collectArrays(symbolic || {}, ["symbolic_patterns", "dominant_symbols", "identity_symbols", "emotional_callbacks"]),
  ];

  const rows = uniqueByText(candidates, itemLabel)
    .map((item) => {
      const label = itemLabel(item);
      return label ? [label, percent(itemScore(item, 75), 75)] : null;
    })
    .filter(Boolean) as string[][];

  return rows.slice(0, 4);
}

function extractResonance(resonance: any): any[] {
  const pairs = collectArrays(resonance || {}, ["resonance_pairs"]);

  if (pairs.length) {
    return pairs
      .map((pair, index) => {
        const left = pair?.left || pair?.a || pair?.memory_a || pair?.source_memory || pair?.source || {};
        const right = pair?.right || pair?.b || pair?.memory_b || pair?.target_memory || pair?.target || {};
        const leftTitle = itemLabel(left);
        const rightTitle = itemLabel(right);
        const pairTitle = firstText(pair?.title, pair?.label, [leftTitle, rightTitle].filter(Boolean).join(" ↔ "));

        return {
          ...pair,
          title: pairTitle || `Par de ressonância ${index + 1}`,
          summary: firstText(
            pair?.summary,
            pair?.description,
            pair?.reason,
            pair?.interpretation,
            "Par de memórias com ressonância narrativa detectada."
          ),
          score: itemScore(pair, 70),
        };
      })
      .filter((item) => itemLabel(item))
      .slice(0, 10);
  }

  const items = collectArrays(resonance || {}, [
    "memories",
    "resonant_memories",
    "memory_resonance",
    "resonances",
    "dominant_resonances",
    "autobiographical_callbacks",
    "items",
    "results",
    "influential_memories",
    "formative_memories",
  ]);

  return uniqueByText(items, itemLabel).slice(0, 10);
}

function buildFundamentalChapters(book: any, resonance: any, continuity: any): any[] {
  const items = collectArraysFromRoots(book || {}, [
    "chapters",
    "fundamental_chapters",
    "chapter_structure",
    "book_structure",
    "chapter_candidates",
    "narrative_eras",
    "core_arcs",
    "structure",
    "items",
    "results",
    "book_chapters",
  ]);

  const enriched = items.map((item, index) => {
    const title = humanizeRuntimeLabel(firstText(itemLabel(item), `Capítulo ${index + 1}`));
    const summary = firstText(
      itemSummary(item),
      item?.chapter_summary,
      item?.narrative_role,
      summarizeRuntimePeriod(item),
      "Capítulo conectado à estrutura autobiográfica do autor."
    );
    const score = normalizeScore(
      itemScore(item, item?.total_memories ? Math.min(92, 52 + Number(item.total_memories)) : 65 + Math.max(0, 12 - index * 2)),
      65
    );

    return {
      ...item,
      title,
      summary,
      score,
      narrative_weight: score,
      evidence_count: countAvailableEvidence(item),
    };
  });

  const direct = uniqueByText(enriched, itemLabel).slice(0, 8);
  if (direct.length) return direct;

  const inferredSources = [
    ...collectArrays(resonance || {}, ["dominant_resonances", "autobiographical_callbacks", "items", "results"]),
    ...collectArrays(continuity || {}, ["patterns", "themes", "continuities", "identity_patterns"]),
  ];

  return uniqueByText(inferredSources, itemLabel)
    .slice(0, 6)
    .map((item, index) => ({
      id: `inferred-${index}`,
      title: `Capítulo ${index + 1}: ${itemLabel(item)}`,
      summary: firstText(itemSummary(item), "Capítulo inferido a partir dos padrões cognitivos disponíveis."),
      score: normalizeScore(itemScore(item, 58), 58),
      source: "inferido pelo runtime cognitivo",
      raw: item,
    }));
}

function buildSynthesis(profile: any, continuity: any, symbolic: any, resonance: any) {
  const direct = firstText(
    collectFirstValue(profile, ["synthesis", "summary", "cognitive_synthesis", "profile_summary", "narrative_summary"]),
    collectFirstValue(continuity, ["synthesis", "summary", "continuity_summary", "narrative_summary"]),
    collectFirstValue(symbolic?.narrative_resonance, ["interpretation"]),
    collectFirstValue(resonance?.resonance_summary, ["interpretation"])
  );

  if (direct) return direct;

  const symbols = extractSymbols(symbolic).slice(0, 3);
  const traits = collectArrays(profile || {}, ["persistent_traits", "traits", "themes", "dominant_themes"])
    .map(itemLabel)
    .filter(Boolean)
    .slice(0, 3);

  const fragments = [];

  if (traits.length) {
    fragments.push(`Os registros apontam recorrência de ${traits.join(", ")}.`);
  }

  if (symbols.length) {
    fragments.push(`Os símbolos mais recorrentes aparecem ligados a ${symbols.join(", ")}.`);
  }

  fragments.push(
    "Esta leitura é derivada dos motores cognitivos da HDUD e deve permanecer sempre rastreável às memórias reais do autor."
  );

  return fragments.join(" ");
}

function evidenceSourceName(key: string) {
  const labels: Record<string, string> = {
    cognitiveProfile: "Perfil Cognitivo",
    symbolicRecurrence: "Recorrência Simbólica",
    memoryResonance: "Ressonância de Memória",
    continuity: "Continuidade Narrativa",
    lifeTimeline: "Linha da Vida",
    lifeEventSignificance: "Significância de Eventos",
    bookOrchestration: "Orquestração do Livro",
  };

  return labels[key] || key;
}

function buildCognitiveEvidence(bundle: Record<string, CognitiveEngineResult<any> | null>) {
  return Object.entries(bundle)
    .filter(([, result]) => result?.ok)
    .map(([key, result]) => {
      const payload = pickPayload(result as any);
      const arrays: any[] = [];
      visit(payload, (value, childKey) => {
        if (!childKey || !Array.isArray(value) || !value.length) return;
        arrays.push({ key: childKey, count: value.length, sample: value.slice(0, 3) });
      });

      const strongestArray = arrays.slice().sort((a, b) => b.count - a.count)[0];
      const directScore = collectFirstValue(payload, [
        "score",
        "continuity_score",
        "resonance_score",
        "recurrence_score",
        "identity_score",
        "confidence",
      ]);
      const count = countAvailableEvidence(payload);
      const label = directScore != null
        ? `${evidenceSourceName(key)} • ${percent(directScore)}`
        : evidenceSourceName(key);

      return {
        label,
        source: result?.endpoint || key,
        count,
        raw: {
          engine: result?.engine || key,
          endpoint: result?.endpoint || key,
          evidence_count: count,
          strongest_collection: strongestArray?.key || null,
          strongest_collection_count: strongestArray?.count || 0,
          sample: strongestArray?.sample || [],
          payload,
        },
      };
    });
}

const fallback = {
  identityStats: [
    ["0%", "continuidade identitária"],
    ["0", "temas/traços observados"],
    ["0", "arquétipos autobiográficos"],
  ] as CognitiveRuntimeStat[],
  persistentSymbols: ["Sem recorrências suficientes ainda"],
  lifeEras: [["Em formação", "As eras serão exibidas quando houver memórias suficientes."]],
  lifeLine: [
    { year: "—", text: "Eventos significativos aparecerão aqui.", x: 92, y: 72 },
  ] as CognitiveRuntimeLifePoint[],
  gravity: [["Perfil em formação", "0%"]],
};

export function useCognitiveProfileRuntime(tokenArg?: string | null): CognitiveProfileRuntime {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [raw, setRaw] = useState<Record<string, CognitiveEngineResult<any> | null>>({
    cognitiveProfile: null,
    symbolicRecurrence: null,
    memoryResonance: null,
    continuity: null,
    lifeTimeline: null,
    lifeEventSignificance: null,
    bookOrchestration: null,
  });

  const token = tokenArg || readToken();

  async function refresh() {
    if (!token) {
      setLoading(false);
      setError("Token de autenticação não encontrado.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const bundle = await getCognitiveProfileBundle(token);
      setRaw(bundle as any);

      const failures = Object.values(bundle).filter((result) => !result.ok);

      if (failures.length === Object.values(bundle).length) {
        setError("Nenhum motor cognitivo respondeu com sucesso.");
      }
    } catch (err: any) {
      setError(err?.message || "Erro ao carregar runtime cognitivo.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return useMemo(() => {
    const cognitiveProfile = pickPayload(raw.cognitiveProfile);
    const symbolicRecurrence = pickPayload(raw.symbolicRecurrence);
    const memoryResonance = pickPayload(raw.memoryResonance);
    const continuity = pickPayload(raw.continuity);
    const lifeTimeline = pickPayload(raw.lifeTimeline);
    const lifeEventSignificance = pickPayload(raw.lifeEventSignificance);
    const bookOrchestration = pickPayload(raw.bookOrchestration);

    const identityStats = extractCognitiveProfileStats(
      cognitiveProfile,
      symbolicRecurrence,
      continuity,
      memoryResonance
    );

    const persistentSymbols = extractSymbols(symbolicRecurrence);
    const lifeEras = buildLifeEras(lifeTimeline, lifeEventSignificance, continuity);
    const lifeLine = buildAutobiographicalECG(lifeEventSignificance, lifeTimeline, continuity);
    const gravity = extractGravity(cognitiveProfile, continuity, memoryResonance, symbolicRecurrence);
    const resonance = extractResonance(memoryResonance);
    const chapters = buildFundamentalChapters(bookOrchestration, memoryResonance, continuity);

    const warnings = Object.values(raw)
      .filter((result) => result && !result.ok)
      .map((result) => `${result?.engine}: ${result?.error}`);

    
	console.log("HDUD_HOOK_V3", {
	  lifePeriods:
		lifeTimeline?.life_periods?.length,

	  chapterCandidates:
		bookOrchestration?.chapter_candidates?.length,

	  bookStructure:
		bookOrchestration?.book_structure?.length,

	  computedLifeEras:
		lifeEras?.length,

	  computedChapters:
		chapters?.length,
	});
	
	return {
      loading,
      error,
      warnings,
      raw,

      identityStats: identityStats.length ? identityStats : fallback.identityStats,
      persistentSymbols: persistentSymbols.length ? persistentSymbols : fallback.persistentSymbols,
      lifeEras: lifeEras.length ? lifeEras : fallback.lifeEras,
      lifeLine: lifeLine.length ? lifeLine : fallback.lifeLine,
      gravity: gravity.length ? gravity : fallback.gravity,

      resonance,
      chapters,
      synthesis: buildSynthesis(cognitiveProfile, continuity, symbolicRecurrence, memoryResonance),
      evidence: buildCognitiveEvidence(raw),

      refresh,
    };
  }, [loading, error, raw]);
}
