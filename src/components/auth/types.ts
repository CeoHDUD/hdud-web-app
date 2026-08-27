export type MemoryBubbleModel = {
  id: string;
  text: string;
  width: number;
  left: string;
  top: string;
  rotate?: number;
  depth?: "front" | "mid" | "back";
};

export type AuthFeedbackTone = "notice" | "error" | "success";
