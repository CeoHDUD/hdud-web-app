import type { MemoryBubbleModel } from "./types";

type Props = {
  bubble: MemoryBubbleModel;
  index: number;
};

export default function MemoryBubble({ bubble, index }: Props) {
  return (
    <div
      className={`hdud-auth-memory-bubble ${bubble.depth ?? "mid"}`}
      style={{
        width: bubble.width,
        maxWidth: bubble.width,
        left: bubble.left,
        top: bubble.top,
        transform: `translate(-50%, -50%) rotate(${bubble.rotate ?? 0}deg)`,
        animationDelay: `${index * 0.45}s`,
      }}
    >
      {bubble.text}
    </div>
  );
}
