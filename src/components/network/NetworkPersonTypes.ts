export type NetworkPerson = {
  id?: number;
  name?: string;
  headline?: string;
  avatar?: string | null;
  location?: string;
  email?: string;
  reasonLabel?: string;
  preview?: string;
  recentActivityLabel?: string;
  totalMemories?: number;
  score?: number;
  relationState?: string;
  signals?: string[];
  reasons?: string[];
  mutualHumanizedText?: string;
  mutualConnections?: number;
};

export type NetworkInsight = {
  id?: number;
  title?: string;
  subtitle?: string;
  tone?: "default" | "positive" | string;
};
