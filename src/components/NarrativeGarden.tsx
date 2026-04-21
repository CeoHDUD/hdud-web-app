// C:\HDUD_DATA\hdud-web-app\src\components\NarrativeGarden.tsx

import React, { useMemo, useState } from "react";

type NarrativeStage =
  | "plantadas"
  | "crescimento"
  | "ebulicao"
  | "sementes"
  | "cultivando"
  | "epicentro"
  | "colheita";

type NarrativeCluster = {
  cluster_id: string;
  title: string;
  stage: NarrativeStage;
  confidence: number;
  memory_count: number;
};

type GardenNodeKind = "cluster" | "action";

type GardenNodeAction =
  | "create"
  | "memories"
  | "boiling"
  | "growth"
  | "seeds"
  | "harvest";

type LabelPlacement = "top" | "right" | "bottom" | "left";

type GardenNode = {
  id: string;
  label: string;
  kind: GardenNodeKind;
  stage: "sementes" | "cultivando" | "ebulicao" | "epicentro" | "colheita" | "action";
  x: number;
  y: number;
  size: number;
  labelPlacement: LabelPlacement;
  action?: GardenNodeAction;
  ring?: 1 | 2 | 3 | 4;
};

type Props = {
  clusters: NarrativeCluster[];
  epicenterId?: string | null;
  onSelect?: (id: string) => void;
  onCreateMemory?: () => void;
  onOpenMemories?: () => void;
  onOpenBoiling?: () => void;
  onOpenGrowth?: () => void;
  onOpenSeeds?: () => void;
  onOpenHarvest?: () => void;
};

const HDUD_LOGO_SRC = "/hdud-spiral.png";

function normalizeLabel(value: string, max = 28) {
  const text = String(value ?? "").trim();
  if (!text) return "Sem título";
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

function normalizeStage(
  stage?: NarrativeStage,
  isEpicenter?: boolean
): "sementes" | "cultivando" | "ebulicao" | "epicentro" | "colheita" {
  if (isEpicenter) return "epicentro";
  if (stage === "epicentro") return "epicentro";
  if (stage === "colheita") return "colheita";
  if (stage === "ebulicao") return "ebulicao";
  if (stage === "crescimento" || stage === "cultivando") return "cultivando";
  return "sementes";
}

function stageColor(stage: GardenNode["stage"]) {
  switch (stage) {
    case "action":
      return "#2F6FD6";
    case "epicentro":
      return "#F2C94C";
    case "ebulicao":
      return "#F57C2F";
    case "cultivando":
      return "#5BC77A";
    case "colheita":
      return "#C89B5C";
    case "sementes":
    default:
      return "#6FCF97";
  }
}

function stageShadow(stage: GardenNode["stage"]) {
  switch (stage) {
    case "action":
      return "0 14px 34px rgba(47, 111, 214, 0.24)";
    case "epicentro":
      return "0 22px 52px rgba(242, 201, 76, 0.32)";
    case "ebulicao":
      return "0 18px 38px rgba(245, 124, 47, 0.26)";
    case "cultivando":
      return "0 14px 30px rgba(91, 199, 122, 0.22)";
    case "colheita":
      return "0 14px 30px rgba(200, 155, 92, 0.22)";
    case "sementes":
    default:
      return "0 12px 26px rgba(111, 207, 151, 0.2)";
  }
}

function scoreCluster(item: NarrativeCluster, isEpicenter: boolean) {
  const stage = normalizeStage(item.stage, isEpicenter);

  const base =
    stage === "epicentro"
      ? 1000
      : stage === "colheita"
      ? 700
      : stage === "ebulicao"
      ? 500
      : stage === "cultivando"
      ? 300
      : 100;

  return base + item.memory_count * 12 + item.confidence * 100;
}

function getClusterSize(stage: GardenNode["stage"], memoryCount: number, confidence: number) {
  if (stage === "epicentro") {
    return Math.max(124, Math.min(156, 124 + memoryCount * 1.4 + confidence * 12));
  }
  if (stage === "ebulicao") {
    return Math.max(82, Math.min(102, 82 + memoryCount * 0.8 + confidence * 8));
  }
  if (stage === "cultivando") {
    return Math.max(58, Math.min(74, 58 + memoryCount * 0.35 + confidence * 6));
  }
  if (stage === "colheita") {
    return Math.max(52, Math.min(66, 52 + memoryCount * 0.25 + confidence * 5));
  }
  return Math.max(34, Math.min(48, 34 + memoryCount * 0.15 + confidence * 4));
}

function labelPlacementForPoint(x: number, y: number): LabelPlacement {
  const dx = x - 50;
  const dy = y - 50;

  if (Math.abs(dx) > Math.abs(dy)) {
    return dx > 0 ? "right" : "left";
  }

  return dy > 0 ? "bottom" : "top";
}

function distributeByStage(
  clusters: NarrativeCluster[],
  epicenterId?: string | null
): {
  epicenter: NarrativeCluster | null;
  boiling: NarrativeCluster[];
  growth: NarrativeCluster[];
  seeds: NarrativeCluster[];
  harvest: NarrativeCluster[];
} {
  const sorted = [...clusters].sort((a, b) => {
    const aEpic = epicenterId ? a.cluster_id === epicenterId : false;
    const bEpic = epicenterId ? b.cluster_id === epicenterId : false;
    return scoreCluster(b, bEpic) - scoreCluster(a, aEpic);
  });

  const epicenter =
    sorted.find((item) => item.cluster_id === epicenterId) ||
    sorted.find((item) => normalizeStage(item.stage, false) === "epicentro") ||
    sorted[0] ||
    null;

  const rest = epicenter
    ? sorted.filter((item) => item.cluster_id !== epicenter.cluster_id)
    : sorted;

  const boiling = rest.filter((item) => normalizeStage(item.stage, false) === "ebulicao");
  const growth = rest.filter((item) => normalizeStage(item.stage, false) === "cultivando");
  const harvest = rest.filter((item) => normalizeStage(item.stage, false) === "colheita");
  const seeds = rest.filter((item) => normalizeStage(item.stage, false) === "sementes");

  return { epicenter, boiling, growth, seeds, harvest };
}

function buildNodes(clusters: NarrativeCluster[], epicenterId?: string | null): GardenNode[] {
  const { epicenter, boiling, growth, seeds, harvest } = distributeByStage(clusters, epicenterId);

  const nodes: GardenNode[] = [];

  const actionNodes: GardenNode[] = [
    {
      id: "__action_create__",
      label: "Criar memória",
      kind: "action",
      stage: "action",
      action: "create",
      x: 10,
      y: 26,
      size: 54,
      labelPlacement: "right",
      ring: 4,
    },
    {
      id: "__action_memories__",
      label: "Memórias",
      kind: "action",
      stage: "action",
      action: "memories",
      x: 90,
      y: 26,
      size: 54,
      labelPlacement: "left",
      ring: 4,
    },
    {
      id: "__action_boiling__",
      label: "Em ebulição",
      kind: "action",
      stage: "action",
      action: "boiling",
      x: 86,
      y: 50,
      size: 48,
      labelPlacement: "left",
      ring: 4,
    },
    {
      id: "__action_growth__",
      label: "Crescimento",
      kind: "action",
      stage: "action",
      action: "growth",
      x: 72,
      y: 80,
      size: 46,
      labelPlacement: "top",
      ring: 4,
    },
    {
      id: "__action_seeds__",
      label: "Sementes",
      kind: "action",
      stage: "action",
      action: "seeds",
      x: 28,
      y: 80,
      size: 46,
      labelPlacement: "top",
      ring: 4,
    },
    {
      id: "__action_harvest__",
      label: "Pronto p/ colheita",
      kind: "action",
      stage: "action",
      action: "harvest",
      x: 14,
      y: 50,
      size: 48,
      labelPlacement: "right",
      ring: 4,
    },
  ];

  nodes.push(...actionNodes);

  if (epicenter) {
    const stage = normalizeStage(epicenter.stage, true);

    nodes.push({
      id: epicenter.cluster_id,
      label: normalizeLabel(epicenter.title, 26),
      kind: "cluster",
      stage,
      x: 31,
      y: 39,
      size: getClusterSize(stage, epicenter.memory_count, epicenter.confidence),
      labelPlacement: "bottom",
      ring: 1,
    });
  }

  const boilingSlots = [
    { x: 69, y: 40 },
    { x: 61, y: 24 },
    { x: 44, y: 20 },
    { x: 56, y: 58 },
  ];

  boiling.slice(0, 4).forEach((cluster, index) => {
    const slot = boilingSlots[index];
    if (!slot) return;

    const stage = normalizeStage(cluster.stage, false);

    nodes.push({
      id: cluster.cluster_id,
      label: normalizeLabel(cluster.title, 24),
      kind: "cluster",
      stage,
      x: slot.x,
      y: slot.y,
      size: getClusterSize(stage, cluster.memory_count, cluster.confidence),
      labelPlacement: labelPlacementForPoint(slot.x, slot.y),
      ring: 2,
    });
  });

  const growthSlots = [
    { x: 80, y: 58 },
    { x: 60, y: 73 },
    { x: 38, y: 74 },
    { x: 23, y: 60 },
  ];

  growth.slice(0, 4).forEach((cluster, index) => {
    const slot = growthSlots[index];
    if (!slot) return;

    const stage = normalizeStage(cluster.stage, false);

    nodes.push({
      id: cluster.cluster_id,
      label: normalizeLabel(cluster.title, 22),
      kind: "cluster",
      stage,
      x: slot.x,
      y: slot.y,
      size: getClusterSize(stage, cluster.memory_count, cluster.confidence),
      labelPlacement: labelPlacementForPoint(slot.x, slot.y),
      ring: 3,
    });
  });

  const seedSlots = [
    { x: 19, y: 66 },
    { x: 32, y: 86 },
    { x: 51, y: 88 },
    { x: 72, y: 86 },
    { x: 86, y: 66 },
    { x: 18, y: 38 },
  ];

  seeds.slice(0, 6).forEach((cluster, index) => {
    const slot = seedSlots[index];
    if (!slot) return;

    const stage = normalizeStage(cluster.stage, false);

    nodes.push({
      id: cluster.cluster_id,
      label: normalizeLabel(cluster.title, 20),
      kind: "cluster",
      stage,
      x: slot.x,
      y: slot.y,
      size: getClusterSize(stage, cluster.memory_count, cluster.confidence),
      labelPlacement: labelPlacementForPoint(slot.x, slot.y),
      ring: 4,
    });
  });

  const harvestSlots = [
    { x: 68, y: 78 },
    { x: 45, y: 83 },
    { x: 83, y: 75 },
  ];

  harvest.slice(0, 3).forEach((cluster, index) => {
    const slot = harvestSlots[index];
    if (!slot) return;

    const stage = normalizeStage(cluster.stage, false);

    nodes.push({
      id: cluster.cluster_id,
      label: normalizeLabel(cluster.title, 22),
      kind: "cluster",
      stage,
      x: slot.x,
      y: slot.y,
      size: getClusterSize(stage, cluster.memory_count, cluster.confidence),
      labelPlacement: labelPlacementForPoint(slot.x, slot.y),
      ring: 4,
    });
  });

  return nodes;
}

function labelStyle(
  placement: LabelPlacement,
  hovered: boolean
): React.CSSProperties {
  const base: React.CSSProperties = {
    position: "absolute",
    maxWidth: 132,
    color: "#51606f",
    fontSize: 14,
    lineHeight: 1.15,
    fontWeight: hovered ? 900 : 800,
    letterSpacing: -0.2,
    textAlign: "center",
    pointerEvents: "none",
    transition: "all 180ms ease",
    opacity: hovered ? 1 : 0.96,
  };

  if (placement === "top") {
    return {
      ...base,
      bottom: "calc(100% + 10px)",
      left: "50%",
      transform: "translateX(-50%)",
    };
  }

  if (placement === "right") {
    return {
      ...base,
      left: "calc(100% + 10px)",
      top: "50%",
      transform: "translateY(-50%)",
      textAlign: "left",
      maxWidth: 150,
    };
  }

  if (placement === "left") {
    return {
      ...base,
      right: "calc(100% + 10px)",
      top: "50%",
      transform: "translateY(-50%)",
      textAlign: "right",
      maxWidth: 150,
    };
  }

  return {
    ...base,
    top: "calc(100% + 10px)",
    left: "50%",
    transform: "translateX(-50%)",
  };
}

export default function NarrativeGarden({
  clusters,
  epicenterId,
  onSelect,
  onCreateMemory,
  onOpenMemories,
  onOpenBoiling,
  onOpenGrowth,
  onOpenSeeds,
  onOpenHarvest,
}: Props) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const nodes = useMemo(() => buildNodes(clusters, epicenterId), [clusters, epicenterId]);

  const totalMemories = useMemo(
    () => clusters.reduce((sum, item) => sum + (Number(item.memory_count) || 0), 0),
    [clusters]
  );

  const hasEpicenter = useMemo(() => {
    if (!clusters.length) return false;
    if (epicenterId) return true;
    return clusters.some((item) => normalizeStage(item.stage, false) === "epicentro");
  }, [clusters, epicenterId]);

  return (
    <div
      style={{
        width: "100%",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 1440,
          padding: "0 0 16px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 20,
            flexWrap: "wrap",
            marginBottom: 18,
          }}
        >
          <div style={{ minWidth: 320, flex: 1 }}>
            <div
              style={{
                color: "#1d2a44",
                fontWeight: 900,
                fontSize: "clamp(34px, 4vw, 64px)",
                letterSpacing: -1.4,
                lineHeight: 0.98,
                marginBottom: 10,
              }}
            >
              Jardim de Memórias
            </div>

            <div
              style={{
                color: "#5c6778",
                fontSize: 15,
                lineHeight: 1.45,
                fontWeight: 700,
                maxWidth: 900,
              }}
            >
              Boa tarde, Alexandre. Última memória hoje. Aqui as memórias são cultivadas,
              reconhecem padrões e amadurecem até virarem capítulos.
            </div>

            <div
              style={{
                marginTop: 8,
                color: "#5c6778",
                fontSize: 15,
                lineHeight: 1.45,
                fontWeight: 700,
              }}
            >
              Seu jardim está em movimento. Algumas memórias estão começando a se aproximar.
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginTop: 6,
              flexWrap: "wrap",
            }}
          >
            {hasEpicenter ? (
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "8px 12px",
                  borderRadius: 999,
                  background: "rgba(242, 201, 76, 0.16)",
                  color: "#6c5411",
                  fontSize: 12,
                  fontWeight: 900,
                  border: "1px solid rgba(242, 201, 76, 0.38)",
                }}
              >
                <span style={{ fontSize: 11 }}>🌟</span>
                <span>Epicentro vivo</span>
              </div>
            ) : null}

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "8px 12px",
                borderRadius: 999,
                background: "#ffffff",
                color: "#24324a",
                fontSize: 12,
                fontWeight: 900,
                border: "1px solid rgba(36, 50, 74, 0.12)",
                boxShadow: "0 10px 20px rgba(26, 38, 61, 0.06)",
              }}
            >
              {`${totalMemories} memória(s)`}
            </div>
          </div>
        </div>

        <div
          style={{
            position: "relative",
            width: "100%",
            minHeight: 860,
            borderRadius: 28,
            overflow: "hidden",
            background:
              "radial-gradient(circle at 50% 46%, rgba(225, 234, 245, 0.72) 0%, rgba(247, 247, 246, 1) 34%, rgba(245, 244, 241, 1) 62%, rgba(244, 244, 242, 1) 100%)",
            border: "1px solid rgba(22, 34, 56, 0.05)",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(circle at 50% 50%, rgba(47, 111, 214, 0.05) 0%, rgba(255,255,255,0) 42%)",
              pointerEvents: "none",
            }}
          />

          {[260, 410, 580, 760].map((ringSize, index) => (
            <div
              key={ringSize}
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: ringSize,
                height: ringSize,
                transform: "translate(-50%, -50%)",
                borderRadius: "50%",
                border: `1px solid rgba(160, 175, 196, ${0.18 - index * 0.025})`,
                pointerEvents: "none",
              }}
            />
          ))}

          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: 236,
              height: 236,
              transform: "translate(-50%, -50%)",
              borderRadius: "50%",
              background:
                "radial-gradient(circle at 30% 30%, #ffffff 0%, #f8f8f7 56%, #eceff3 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow:
                "0 26px 60px rgba(30, 41, 59, 0.12), inset 0 1px 0 rgba(255,255,255,0.98)",
              border: "1px solid rgba(160, 175, 196, 0.18)",
              zIndex: 2,
            }}
          >
            <img
              src={HDUD_LOGO_SRC}
              alt="HDUD"
              style={{
                width: 150,
                height: 150,
                objectFit: "contain",
                display: "block",
              }}
              onError={(e) => {
                const target = e.currentTarget;
                target.style.display = "none";
                const fallback = target.nextElementSibling as HTMLDivElement | null;
                if (fallback) fallback.style.display = "flex";
              }}
            />
            <div
              style={{
                display: "none",
                alignItems: "center",
                justifyContent: "center",
                width: 150,
                height: 150,
                borderRadius: "50%",
                color: "#1f4f99",
                fontSize: 38,
                fontWeight: 900,
                letterSpacing: -1,
              }}
            >
              HDUD
            </div>
          </div>

          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "calc(50% + 145px)",
              transform: "translateX(-50%)",
              color: "#385282",
              fontSize: 36,
              fontWeight: 900,
              letterSpacing: -1.4,
              zIndex: 2,
              pointerEvents: "none",
            }}
          >
            HDUD
          </div>

          {nodes.map((node) => {
            const isHovered = hoveredId === node.id;
            const isAction = node.kind === "action";

            return (
              <div
                key={node.id}
                style={{
                  position: "absolute",
                  left: `${node.x}%`,
                  top: `${node.y}%`,
                  transform: "translate(-50%, -50%)",
                  zIndex: isHovered ? 5 : 3,
                }}
              >
                <button
                  type="button"
                  title={node.label}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => {
                    if (node.action === "create") {
                      onCreateMemory?.();
                      return;
                    }
                    if (node.action === "memories") {
                      onOpenMemories?.();
                      return;
                    }
                    if (node.action === "boiling") {
                      onOpenBoiling?.();
                      return;
                    }
                    if (node.action === "growth") {
                      onOpenGrowth?.();
                      return;
                    }
                    if (node.action === "seeds") {
                      onOpenSeeds?.();
                      return;
                    }
                    if (node.action === "harvest") {
                      onOpenHarvest?.();
                      return;
                    }
                    onSelect?.(node.id);
                  }}
                  style={{
                    width: node.size,
                    height: node.size,
                    borderRadius: "50%",
                    border: isAction ? "2px solid rgba(255,255,255,0.28)" : "none",
                    background: stageColor(node.stage),
                    boxShadow: stageShadow(node.stage),
                    cursor: "pointer",
                    transition: "transform 180ms ease, box-shadow 180ms ease, filter 180ms ease",
                    transform: isHovered ? "scale(1.05)" : "scale(1)",
                    position: "relative",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      inset: 0,
                      borderRadius: "50%",
                      background:
                        "radial-gradient(circle at 30% 28%, rgba(255,255,255,0.42), rgba(255,255,255,0) 56%)",
                      pointerEvents: "none",
                    }}
                  />
                </button>

                <div style={labelStyle(node.labelPlacement, isHovered)}>{node.label}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}